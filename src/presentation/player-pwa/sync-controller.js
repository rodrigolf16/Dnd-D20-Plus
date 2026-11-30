import { normalizeRoomCode } from '../../domain/sync/player-payload.js';
import {
  loadLastRoomCode,
  saveCachedSyncPayload,
  saveLastRoomCode
} from '../../infrastructure/storage/player-pwa-storage.js';
import { RondaLiveClient } from '../../infrastructure/sync/live-client.js';
import { $, $$, closeDialog, openDialog, showToast } from '../shared/dom.js';
import { getSelectedCharacter, pwaState } from './pwa-state.js';

export function updateSyncBadges(info) {
  const pills = [$('#pickerSyncBtn'), $('#liveSyncBtn')];
  const map = {
    offline: { text: 'Sin conexión', title: 'Sin conexión', detail: 'Usando las fichas guardadas en tu celular.' },
    connecting: { text: 'Conectando…', title: `Conectando a ${info.roomCode}…`, detail: 'Buscando la mesa del DM…' },
    connected: { text: 'En vivo', title: `Conectado · Mesa ${info.roomCode}`, detail: 'Recibiendo turnos y vida en vivo desde la mesa.' },
    reconnecting: { text: 'Reconectando…', title: 'Reconectando…', detail: info.error || 'Esperando señal de la mesa del DM.' },
    error: { text: 'Sin mesa', title: 'No conectado', detail: info.error || 'Seguís teniendo tu guía completa sin internet.' }
  };
  const meta = map[info.status] || map.offline;

  pills.forEach(p => {
    if (!p) return;
    p.className = `sync-pill ${info.status}`;
    const span = p.querySelector('span');
    if (span) span.textContent = meta.text;
  });

  const box = $('#syncStatusBox');
  if (box) box.className = `sync-status-box ${info.status}`;
  $('#syncModalTitle').textContent = meta.title;
  $('#syncModalDetail').textContent = meta.detail;
  $('#disconnectRoomBtn').hidden = info.status === 'offline';
  $('#connectRoomBtn').innerHTML = info.status === 'connected' ? 'Reconectar <span>⟳</span>' : 'Conectar <span>→</span>';
}

function getResourceSignature(payload, charId) {
  const ch = payload?.characters?.find(x => x.id === charId);
  if (!ch) return '';
  return JSON.stringify([
    payload.round,
    payload.activeTurnId,
    ch.turnState,
    ch.turnAttacksRemaining,
    ch.turnNickUsed,
    ch.turnMovement,
    ch.raging,
    ch.markedTargetName
  ]);
}

export function initPlayerSyncController({ onRenderApp, onRenderPicker }) {
  const client = new RondaLiveClient({
    getSelectedCharacter: () => {
      const c = getSelectedCharacter();
      return c ? { id: c.id, name: c.name } : { id: '', name: 'Eligiendo personaje…' };
    },
    onStatusChange: info => {
      updateSyncBadges(info);
      if (info.status === 'connected') {
        showToast(`✓ Conectado en vivo a la mesa ${info.roomCode}`, '#playerToast', 2800);
        closeDialog($('#connectDialog'));
      }
      if (getSelectedCharacter()) onRenderApp();
    },
    onSync: payload => {
      const prevSig = getResourceSignature(pwaState.livePayload, pwaState.selectedCharId);
      const nextSig = getResourceSignature(payload, pwaState.selectedCharId);
      pwaState.livePayload = payload;
      saveCachedSyncPayload(payload);
      const c = getSelectedCharacter();
      if (c) {
        if (c.raging) pwaState.classMods.rage = true;
        if (c.markedTargetName) pwaState.classMods.huntersMark = true;
        if (pwaState.waitingForDm && prevSig && prevSig !== nextSig) {
          pwaState.waitingForDm = false;
          pwaState.selectedMove = null;
          showToast('✓ Resultado anotado por el DM — elegí cómo seguir tu turno', '#playerToast', 3000);
        }
        onRenderApp();
      } else {
        onRenderPicker();
      }
    }
  });
  pwaState.liveClient = client;

  const connectDialog = $('#connectDialog');
  const openConnectModal = () => {
    const saved = loadLastRoomCode();
    if (!$('#roomCodeInput').value && saved) $('#roomCodeInput').value = saved;
    openDialog(connectDialog, { focusSelector: '#roomCodeInput' });
  };
  $('#pickerSyncBtn').addEventListener('click', openConnectModal);
  $('#liveSyncBtn').addEventListener('click', openConnectModal);
  $$('[data-close-dialog]').forEach(btn => btn.addEventListener('click', () => closeDialog(connectDialog)));

  $('#connectRoomBtn').addEventListener('click', () => {
    const code = normalizeRoomCode($('#roomCodeInput').value);
    if (!code || code.length < 4) {
      showToast('Escribí el código de mesa del DM (mín. 4 caracteres)', '#playerToast', 2800);
      return;
    }
    $('#roomCodeInput').value = code;
    saveLastRoomCode(code);
    client.connect(code);
  });

  $('#disconnectRoomBtn').addEventListener('click', () => {
    client.disconnect();
    pwaState.livePayload = null;
    pwaState.waitingForDm = false;
    saveLastRoomCode('');
    showToast('Volviste al modo sin conexión', '#playerToast', 2800);
    onRenderApp();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      client.reconnectIfNeeded();
      client.requestSync();
    }
  });
  window.addEventListener('online', () => client.reconnectIfNeeded());

  return client;
}
