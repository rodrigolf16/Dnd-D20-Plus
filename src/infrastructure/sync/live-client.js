import { normalizeRoomCode, peerIdForCode } from '../../domain/sync/player-payload.js';
import { PEER_CONFIG } from './peer-config.js';

export class RondaLiveClient {
  constructor({ onSync, onStatusChange, getSelectedCharacter }) {
    this.onSync = onSync || (() => {});
    this.onStatusChange = onStatusChange || (() => {});
    this.getSelectedCharacter = getSelectedCharacter || (() => ({ id: '', name: '' }));
    this.peer = null;
    this.conn = null;
    this.roomCode = '';
    this.status = 'offline';
    this.error = '';
    this.reconnectTimer = null;
    this.heartbeatTimer = null;
    this.lastPongAt = 0;
    this.manualDisconnect = false;
  }

  emitStatus() {
    this.onStatusChange({ status: this.status, roomCode: this.roomCode, error: this.error });
  }

  stopHeartbeat() {
    clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = null;
  }

  startHeartbeat(conn) {
    this.stopHeartbeat();
    this.lastPongAt = Date.now();
    this.heartbeatTimer = setInterval(() => {
      if (this.conn !== conn || this.manualDisconnect) { this.stopHeartbeat(); return; }
      if (!conn.open) return;
      if (Date.now() - this.lastPongAt > 26000) {
        this.status = 'reconnecting';
        this.error = 'Señal perdida · reconectando…';
        this.emitStatus();
        this.scheduleReconnect(1200);
        return;
      }
      try { conn.send({ type: 'PING', ts: Date.now() }); } catch {}
    }, 8000);
  }

  connect(code) {
    const clean = normalizeRoomCode(code);
    if (!clean || clean.length < 4) {
      this.status = 'error';
      this.error = 'Escribe un código de sala válido (mín. 4 caracteres).';
      this.emitStatus();
      return;
    }
    if (typeof window.Peer !== 'function') {
      this.status = 'error';
      this.error = 'PeerJS no disponible. Usa el modo offline.';
      this.emitStatus();
      return;
    }

    this.disconnect(true);
    this.manualDisconnect = false;
    this.roomCode = clean;
    this.status = 'connecting';
    this.error = '';
    this.emitStatus();

    const peer = new window.Peer(undefined, PEER_CONFIG);
    this.peer = peer;

    peer.on('open', () => {
      if (this.peer !== peer) return;
      this.openDataConnection(peer, clean);
    });

    peer.on('error', err => {
      if (this.peer !== peer) return;
      if (this.conn?.open) return; // Keep healthy WebRTC P2P connection alive!
      const type = err?.type || '';
      this.status = 'error';
      this.error = type === 'peer-unavailable'
        ? `No se encontró la sala «${clean}». Verifica que el DM haya pulsado «Iniciar sala».`
        : 'No se pudo conectar con la mesa del DM. Sigues teniendo tu guía offline.';
      this.emitStatus();
      this.scheduleReconnect(type === 'peer-unavailable' ? 5000 : 4000);
    });

    // CRITICAL FIX: PeerJS signaling disconnects idle sockets while WebRTC DataConnection stays OPEN!
    peer.on('disconnected', () => {
      if (this.peer !== peer || this.manualDisconnect) return;
      if (this.conn?.open) {
        setTimeout(() => {
          if (this.peer === peer && !peer.destroyed && peer.disconnected) {
            try { peer.reconnect(); } catch {}
          }
        }, 2000);
        return;
      }
      this.status = 'reconnecting';
      this.emitStatus();
      this.scheduleReconnect(2500);
    });
  }

  openDataConnection(peer, cleanCode) {
    const conn = peer.connect(peerIdForCode(cleanCode), { reliable: true, serialization: 'json' });
    this.conn = conn;

    const connectTimeout = setTimeout(() => {
      if (this.conn === conn && !conn.open && !this.manualDisconnect) {
        this.status = 'error';
        this.error = `Tiempo agotado buscando la sala «${cleanCode}». Revisa que el DM siga con la sala abierta.`;
        this.emitStatus();
        this.scheduleReconnect(4000);
      }
    }, 10000);

    conn.on('open', () => {
      clearTimeout(connectTimeout);
      if (this.conn !== conn) return;
      this.status = 'connected';
      this.error = '';
      this.emitStatus();
      this.startHeartbeat(conn);
      this.sendHello();
    });

    conn.on('data', msg => {
      this.lastPongAt = Date.now();
      if (msg?.type === 'PONG') return;
      if (msg?.type === 'PLAYER_SYNC' && msg.payload) this.onSync(msg.payload);
    });

    conn.on('close', () => {
      clearTimeout(connectTimeout);
      this.stopHeartbeat();
      if (this.conn !== conn || this.manualDisconnect) return;
      this.status = 'reconnecting';
      this.error = 'Conexión pausada · reintentando…';
      this.emitStatus();
      this.scheduleReconnect(2500);
    });

    conn.on('error', () => {
      clearTimeout(connectTimeout);
      if (this.conn !== conn || this.manualDisconnect) return;
      if (!conn.open) {
        this.status = 'reconnecting';
        this.emitStatus();
        this.scheduleReconnect(3000);
      }
    });
  }

  safeSend(obj) {
    if (!this.conn || !this.conn.open) return false;
    try { this.conn.send(obj); return true; } catch { return false; }
  }

  sendHello() {
    const sel = this.getSelectedCharacter() || {};
    this.safeSend({ type: 'HELLO', characterId: sel.id || '', characterName: sel.name || 'Jugador' });
  }

  requestSync() { this.safeSend({ type: 'REQUEST_SYNC' }); }
  sendPlayerAction(action) { return this.safeSend({ type: 'PLAYER_ACTION', action, sentAt: Date.now() }); }
  sendPlayerPreview(preview) { return this.safeSend({ type: 'PLAYER_PREVIEW', preview, sentAt: Date.now() }); }
  sendDiceRoll(spec) { return this.safeSend({ type: 'PLAYER_DICE_ROLL', spec, sentAt: Date.now() }); }
  sendInventoryUpdate(inventory) { return this.safeSend({ type: 'PLAYER_INVENTORY', inventory, sentAt: Date.now() }); }
  sendEndTurn(characterId, characterName) { return this.safeSend({ type: 'PLAYER_END_TURN', characterId, characterName, sentAt: Date.now() }); }

  scheduleReconnect(delayMs) {
    if (this.manualDisconnect || !this.roomCode) return;
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      if (!this.manualDisconnect && this.roomCode && !this.conn?.open) this.connect(this.roomCode);
    }, delayMs);
  }

  reconnectIfNeeded() {
    if (!this.manualDisconnect && this.roomCode && !this.conn?.open && this.status !== 'connecting') {
      this.connect(this.roomCode);
    }
  }

  disconnect(silent = false) {
    this.manualDisconnect = true;
    this.stopHeartbeat();
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    if (this.conn) { try { this.conn.close(); } catch {} this.conn = null; }
    if (this.peer) { try { this.peer.destroy(); } catch {} this.peer = null; }
    if (!silent) {
      this.roomCode = '';
      this.status = 'offline';
      this.error = '';
      this.emitStatus();
    }
  }
}
