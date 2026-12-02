import { broadcastStateNow, byId, emitToast, getState, notify, uiState } from '../../application/store/encounter-store.js';
import { addLog } from '../../application/use-cases/combat-log.js';
import { executeMobilePlayerAction } from '../../application/use-cases/mobile-action-executor.js';
import { updateCharacterSessionLoadout } from '../../application/use-cases/session-loadout-actions.js';
import { nextTurn } from '../../application/use-cases/turn-flow.js';
import { $ } from '../shared/dom.js';
import {
  handleMobileDiceRoll,
  handleMobileInventoryUpdate,
  handleMobileResourceToggle
} from './mobile-dice-inv-handler.js';

let livePreviewClearTimer = null;

export function clearPendingMobileAction() {
  const banner = $('#mobileActionBanner');
  if (banner) banner.hidden = true;
}

function scheduleLivePreviewClear(stamp) {
  if (livePreviewClearTimer) clearTimeout(livePreviewClearTimer);
  livePreviewClearTimer = setTimeout(() => {
    const state = getState();
    if (state?.livePreview?.stamp === stamp) {
      state.livePreview = null;
      broadcastStateNow();
      notify('map');
    }
  }, 3200);
}

export function handleIncomingMobileMessage(msg, clientInfo) {
  if (!msg || typeof msg !== 'object') return;
  const state = getState();

  if (msg.type === 'PLAYER_DICE_ROLL' && msg.spec) {
    handleMobileDiceRoll(msg.spec, clientInfo);
    return;
  }

  if (msg.type === 'PLAYER_INVENTORY' && msg.inventory) {
    handleMobileInventoryUpdate(msg.inventory, clientInfo);
    return;
  }

  if (msg.type === 'PLAYER_LOADOUT' && msg.loadout) {
    const c = byId(msg.characterId || clientInfo?.characterId);
    if (c) updateCharacterSessionLoadout(c, msg.loadout, 'celular');
    return;
  }

  if (msg.type === 'PLAYER_TOGGLE_RESOURCE') {
    handleMobileResourceToggle(msg, clientInfo);
    return;
  }

  if (msg.type === 'PLAYER_PREVIEW') {
    const p = msg.preview || null;
    if (!p) {
      state.livePreview = null;
      broadcastStateNow();
      notify('map');
      return;
    }
    const c = byId(p.characterId || clientInfo?.characterId);
    const tgt = p.targetId ? byId(p.targetId) : null;
    state.livePreview = {
      actorId: c?.id || p.characterId || '',
      actorName: c?.name || p.characterName || 'Jugador',
      targetId: tgt?.id || '',
      targetName: tgt?.name || p.targetName || '',
      weaponName: p.weaponName || '',
      spellName: p.spellName || '',
      title: p.title || p.weaponName || p.spellName || '',
      kind: p.kind || 'preview',
      source: 'mobile'
    };
    if (c && state.activeTurnId === c.id && tgt) {
      state.currentTargetId = tgt.id;
      uiState.mapCombat.targetId = tgt.id;
    }
    broadcastStateNow();
    notify('map');
    return;
  }

  if (msg.type === 'PLAYER_ACTION' && msg.action) {
    const act = msg.action;
    const c = byId(act.characterId || clientInfo?.characterId);
    const tgt = act.targetId ? byId(act.targetId) : null;
    if (tgt) {
      state.currentTargetId = tgt.id;
      uiState.mapCombat.targetId = tgt.id;
    }
    const stamp = Date.now();
    state.livePreview = tgt ? {
      actorId: c?.id || act.characterId || '',
      actorName: c?.name || act.characterName || 'Jugador',
      targetId: tgt.id,
      targetName: tgt.name,
      weaponName: act.weaponName || '',
      spellName: act.spellName || '',
      title: act.title || '',
      kind: act.kind || 'action',
      source: 'mobile',
      stamp
    } : null;
    clearPendingMobileAction();
    if (c) {
      executeMobilePlayerAction(c, act, tgt);
    }
    if (state.livePreview) scheduleLivePreviewClear(stamp);
    return;
  }

  if (msg.type === 'PLAYER_END_TURN') {
    const cid = msg.characterId || clientInfo?.characterId;
    const c = byId(cid);
    if (!c) return;
    if (state.activeTurnId !== c.id) {
      emitToast(`📱 ${c.name} tocó Fin de turno, pero no es su turno activo`);
      return;
    }
    clearPendingMobileAction();
    state.livePreview = null;
    addLog(c.name, 'finaliza su turno desde el celular', 'Avanzando al siguiente combatiente', '✓');
    nextTurn();
  }
}

export function initMobileActionBanner() {
  $('#mobileActionOpenBtn')?.addEventListener('click', clearPendingMobileAction);
  $('#mobileActionDismissBtn')?.addEventListener('click', clearPendingMobileAction);
}
