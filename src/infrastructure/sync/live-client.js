import { normalizeRoomCode } from '../../domain/sync/player-payload.js';
import { MqttWsClient } from './mqtt-ws-client.js';

const DEVICE_ID_KEY = 'ronda_mobile_device_id_v2';

function getStableDeviceId() {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id = `mob-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return `mob-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export class RondaLiveClient {
  constructor({ onSync, onStatusChange, getSelectedCharacter }) {
    this.onSync = onSync || (() => {});
    this.onStatusChange = onStatusChange || (() => {});
    this.getSelectedCharacter = getSelectedCharacter || (() => ({ id: '', name: '' }));
    this.deviceId = getStableDeviceId();
    this.mqtt = null;
    this.roomCode = '';
    this.status = 'offline';
    this.error = '';
    this.heartbeatTimer = null;
    this.helloTimer = null;
    this.lastHostSeenAt = 0;
    this.manualDisconnect = false;

    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', () => this.sendBye());
    }
  }

  topicPrefix() {
    return `ronda20/v2/${normalizeRoomCode(this.roomCode)}`;
  }

  emitStatus() {
    this.onStatusChange({ status: this.status, roomCode: this.roomCode, error: this.error });
  }

  stopTimers() {
    clearInterval(this.heartbeatTimer);
    clearInterval(this.helloTimer);
    this.heartbeatTimer = null;
    this.helloTimer = null;
  }

  startLoops() {
    this.stopTimers();
    this.heartbeatTimer = setInterval(() => {
      if (this.manualDisconnect || !this.mqtt?.connected) return;
      const sel = this.getSelectedCharacter() || {};
      this.publish({
        type: 'PING',
        characterId: sel.id || '',
        characterName: sel.name || 'Jugador',
        ts: Date.now()
      });
      if (this.status === 'connected' && Date.now() - this.lastHostSeenAt > 30000) {
        this.status = 'reconnecting';
        this.error = 'Esperando respuesta de la mesa del DM…';
        this.emitStatus();
      }
    }, 9000);

    this.helloTimer = setInterval(() => {
      if (this.manualDisconnect || !this.mqtt?.connected || this.status === 'connected') return;
      this.sendHello();
    }, 3500);
  }

  connect(code) {
    const clean = normalizeRoomCode(code);
    if (!clean || clean.length < 4) {
      this.status = 'error';
      this.error = 'Escribe un código de sala válido (mín. 4 caracteres).';
      this.emitStatus();
      return;
    }

    this.disconnect(true);
    this.manualDisconnect = false;
    this.roomCode = clean;
    this.status = 'connecting';
    this.error = 'Conectando con la sala…';
    this.lastHostSeenAt = 0;
    this.emitStatus();

    const mqtt = new MqttWsClient({
      clientIdPrefix: `r20pl-${clean.toLowerCase()}`,
      onConnect: () => {
        if (this.mqtt !== mqtt || this.manualDisconnect) return;
        mqtt.subscribe(`${this.topicPrefix()}/h2c`);
        this.error = `Buscando sala «${clean}»… verifica que el DM haya pulsado «Iniciar sala».`;
        this.emitStatus();
        this.sendHello();
        this.startLoops();
      },
      onMessage: (_topic, raw) => {
        if (this.mqtt !== mqtt || this.manualDisconnect) return;
        let msg;
        try { msg = JSON.parse(raw); } catch { return; }
        this.handleHostPacket(msg);
      },
      onDisconnect: () => {
        if (this.mqtt !== mqtt || this.manualDisconnect) return;
        this.status = 'reconnecting';
        this.error = 'Conexión pausada · reconectando automáticamente…';
        this.emitStatus();
      }
    });

    this.mqtt = mqtt;
    mqtt.connect();
  }

  handleHostPacket(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.targetDeviceId && msg.targetDeviceId !== this.deviceId) return;
    if (msg.type === 'PONG' && msg.deviceId && msg.deviceId !== this.deviceId) return;

    this.lastHostSeenAt = Date.now();
    if (this.status !== 'connected') {
      this.status = 'connected';
      this.error = '';
      this.emitStatus();
    }
    if (msg.type === 'PLAYER_SYNC' && msg.payload) {
      this.onSync(msg.payload);
    }
  }

  publish(obj) {
    if (!this.mqtt?.connected || !this.roomCode) return false;
    const sel = this.getSelectedCharacter() || {};
    return this.mqtt.publish(`${this.topicPrefix()}/c2h`, {
      deviceId: this.deviceId,
      characterId: sel.id || '',
      characterName: sel.name || 'Jugador',
      ...obj
    });
  }

  sendHello() { return this.publish({ type: 'HELLO' }); }
  sendBye() { return this.publish({ type: 'BYE' }); }
  requestSync() { return this.publish({ type: 'REQUEST_SYNC' }); }
  sendPlayerAction(action) { return this.publish({ type: 'PLAYER_ACTION', action, sentAt: Date.now() }); }
  sendPlayerPreview(preview) { return this.publish({ type: 'PLAYER_PREVIEW', preview, sentAt: Date.now() }); }
  sendDiceRoll(spec) { return this.publish({ type: 'PLAYER_DICE_ROLL', spec, sentAt: Date.now() }); }
  sendInventoryUpdate(inventory) { return this.publish({ type: 'PLAYER_INVENTORY', inventory, sentAt: Date.now() }); }
  sendLoadoutUpdate(characterId, loadout) { return this.publish({ type: 'PLAYER_LOADOUT', characterId, loadout, sentAt: Date.now() }); }
  sendResourceToggle(characterId, resourceKey, available) {
    return this.publish({ type: 'PLAYER_TOGGLE_RESOURCE', characterId, resourceKey, available, sentAt: Date.now() });
  }
  sendEndTurn(characterId, characterName) { return this.publish({ type: 'PLAYER_END_TURN', characterId, characterName, sentAt: Date.now() }); }

  reconnectIfNeeded() {
    if (this.manualDisconnect || !this.roomCode) return;
    if (!this.mqtt?.connected) {
      this.connect(this.roomCode);
    } else {
      this.sendHello();
    }
  }

  disconnect(silent = false) {
    this.manualDisconnect = true;
    this.stopTimers();
    this.sendBye();
    if (this.mqtt) {
      const old = this.mqtt;
      this.mqtt = null;
      old.close();
    }
    if (!silent) {
      this.roomCode = '';
      this.status = 'offline';
      this.error = '';
      this.emitStatus();
    }
  }
}
