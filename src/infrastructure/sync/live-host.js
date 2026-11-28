import { generateRoomCode, normalizeRoomCode } from '../../domain/sync/player-payload.js';
import { getSavedRoomCode, saveRoomCode } from './peer-config.js';
import { MqttWsClient } from './mqtt-ws-client.js';

const CLIENT_STALE_MS = 32000;

export class RondaLiveHost {
  constructor({ getPayload, onStatusChange, onClientMessage }) {
    this.getPayload = getPayload;
    this.onStatusChange = onStatusChange || (() => {});
    this.onClientMessage = onClientMessage || (() => {});
    this.mqtt = null;
    this.code = getSavedRoomCode();
    this.status = 'idle';
    this.error = '';
    this.clients = new Map(); // keyed strictly by deviceId (never duplicates!)
    this.pushTimer = null;
    this.pruneTimer = null;
  }

  topicPrefix() {
    return `ronda20/v2/${normalizeRoomCode(this.code)}`;
  }

  isActive() {
    return this.status === 'open' || this.status === 'connecting';
  }

  getConnectedClients() {
    return [...this.clients.values()].map(c => ({
      peerId: c.deviceId,
      characterId: c.characterId || '',
      characterName: c.characterName || 'Jugador conectado'
    }));
  }

  emitStatus() {
    this.onStatusChange({
      status: this.status,
      code: this.code,
      error: this.error,
      clients: this.getConnectedClients()
    });
  }

  start(explicitCode) {
    this.code = explicitCode ? (saveRoomCode(explicitCode) || getSavedRoomCode()) : getSavedRoomCode();
    this.stop(true);
    this.status = 'connecting';
    this.error = '';
    this.emitStatus();

    const mqtt = new MqttWsClient({
      clientIdPrefix: `r20dm-${this.code.toLowerCase()}`,
      onConnect: () => {
        if (this.mqtt !== mqtt) return;
        mqtt.subscribe(`${this.topicPrefix()}/c2h`);
        this.status = 'open';
        this.error = '';
        this.emitStatus();
        this.broadcastNow();
      },
      onMessage: (_topic, raw) => {
        if (this.mqtt !== mqtt) return;
        let msg;
        try { msg = JSON.parse(raw); } catch { return; }
        this.handleClientPacket(msg);
      },
      onDisconnect: () => {
        if (this.mqtt !== mqtt) return;
        this.status = 'connecting';
        this.error = 'Reconectando con servidor de sala…';
        this.emitStatus();
      }
    });

    this.mqtt = mqtt;
    mqtt.connect();
    this.startPruneLoop();
  }

  startPruneLoop() {
    clearInterval(this.pruneTimer);
    this.pruneTimer = setInterval(() => {
      const now = Date.now();
      let changed = false;
      this.clients.forEach((entry, id) => {
        if (now - entry.lastSeenAt > CLIENT_STALE_MS) {
          this.clients.delete(id);
          changed = true;
        }
      });
      if (changed) this.emitStatus();
    }, 8000);
  }

  publishToClients(obj) {
    if (!this.mqtt?.connected) return false;
    return this.mqtt.publish(`${this.topicPrefix()}/h2c`, obj);
  }

  handleClientPacket(msg) {
    if (!msg || typeof msg !== 'object') return;
    const deviceId = String(msg.deviceId || '').trim();
    if (!deviceId) return;

    if (msg.type === 'BYE') {
      if (this.clients.delete(deviceId)) this.emitStatus();
      return;
    }

    const prev = this.clients.get(deviceId);
    const charId = String(msg.characterId || prev?.characterId || '');
    const charName = String(msg.characterName || prev?.characterName || 'Jugador conectado');
    const changed = !prev || prev.characterName !== charName || prev.characterId !== charId;
    this.clients.set(deviceId, { deviceId, characterId: charId, characterName: charName, lastSeenAt: Date.now() });
    if (changed) this.emitStatus();

    if (msg.type === 'PING') {
      this.publishToClients({ type: 'PONG', deviceId, ts: msg.ts || Date.now() });
      return;
    }
    if (msg.type === 'HELLO' || msg.type === 'REQUEST_SYNC') {
      const payload = this.getPayload();
      if (payload) this.publishToClients({ type: 'PLAYER_SYNC', targetDeviceId: deviceId, payload });
      return;
    }
    if (['PLAYER_ACTION', 'PLAYER_END_TURN', 'PLAYER_PREVIEW', 'PLAYER_DICE_ROLL', 'PLAYER_INVENTORY'].includes(msg.type)) {
      this.onClientMessage(msg, { peerId: deviceId, characterId: charId, characterName: charName });
    }
  }

  broadcastNow() {
    if (this.status !== 'open' || !this.mqtt?.connected) return;
    const payload = this.getPayload();
    if (!payload) return;
    this.publishToClients({ type: 'PLAYER_SYNC', payload });
  }

  broadcastThrottled() {
    if (this.status !== 'open' || this.clients.size === 0 || this.pushTimer) return;
    this.pushTimer = setTimeout(() => {
      this.pushTimer = null;
      this.broadcastNow();
    }, 220);
  }

  regenerateCode() {
    const next = saveRoomCode(generateRoomCode());
    this.code = next;
    if (this.isActive()) this.start(next);
    else this.emitStatus();
    return next;
  }

  stop(silent = false) {
    clearTimeout(this.pushTimer);
    clearInterval(this.pruneTimer);
    this.pushTimer = null;
    this.pruneTimer = null;
    this.clients.clear();
    if (this.mqtt) {
      const old = this.mqtt;
      this.mqtt = null;
      old.close();
    }
    this.status = 'idle';
    this.error = '';
    if (!silent) this.emitStatus();
  }
}
