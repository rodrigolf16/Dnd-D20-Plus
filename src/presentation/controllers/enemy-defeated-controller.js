import { byId, getState, saveState, subscribeEnemyDefeated } from '../../application/store/encounter-store.js';
import { addLog } from '../../application/use-cases/combat-log.js';
import { $, showToast } from '../shared/dom.js';

const pendingQueue = [];
let currentItem = null;

function showNextDefeatedItem() {
  const bar = $('#enemyDefeatedBar');
  const msg = $('#enemyDefeatedMsg');
  if (!bar || !msg) return;
  currentItem = pendingQueue.shift() || null;
  if (!currentItem) {
    bar.hidden = true;
    return;
  }
  const extra = pendingQueue.length ? ` (+${pendingQueue.length} más)` : '';
  msg.textContent = `«${currentItem.enemyName}» llegó a 0 PG (${currentItem.killerName})${extra}.`;
  bar.hidden = false;
}

export function initEnemyDefeatedPrompt() {
  const bar = $('#enemyDefeatedBar');
  if (!bar) return;

  subscribeEnemyDefeated(info => {
    if (currentItem?.enemyId === info.enemyId || pendingQueue.some(x => x.enemyId === info.enemyId)) return;
    pendingQueue.push(info);
    if (!currentItem) showNextDefeatedItem();
    else {
      const msg = $('#enemyDefeatedMsg');
      if (msg) msg.textContent = `«${currentItem.enemyName}» llegó a 0 PG (${currentItem.killerName}) (+${pendingQueue.length} más).`;
    }
  });

  $('#enemyKeepDownedBtn')?.addEventListener('click', () => {
    const name = currentItem?.enemyName || 'El enemigo';
    showNextDefeatedItem();
    showToast(`${name} queda caído en el mapa`);
  });

  $('#enemyDefeatedCloseBtn')?.addEventListener('click', showNextDefeatedItem);

  $('#enemyMoveToReserveBtn')?.addEventListener('click', () => {
    const state = getState();
    const enemy = currentItem ? byId(currentItem.enemyId) : null;
    const tok = enemy ? state.map?.tokens?.[enemy.id] : null;
    if (enemy && tok) {
      const prevStaged = !!tok.staged;
      const prevHidden = !!tok.hidden;
      tok.staged = true;
      tok.hidden = true;
      addLog('DM', `retira a ${enemy.name} del mapa`, 'Movido a la reserva de enemigos', '◌');
      saveState('all');
      showToast(`${enemy.name} quitado del mapa`, '#toast', 6000, {
        label: 'Deshacer',
        onClick: () => {
          const curTok = getState().map?.tokens?.[enemy.id];
          if (!curTok) return;
          curTok.staged = prevStaged;
          curTok.hidden = prevHidden;
          saveState('all');
          showToast(`${enemy.name} devuelto al mapa`);
        }
      });
    }
    showNextDefeatedItem();
  });

  $('#enemyRemoveEncounterBtn')?.addEventListener('click', () => {
    const state = getState();
    const idx = currentItem ? state.combatants.findIndex(x => x.id === currentItem.enemyId) : -1;
    const enemy = idx >= 0 ? state.combatants[idx] : null;
    if (enemy) {
      const enemySnap = structuredClone(enemy);
      const tokenSnap = state.map?.tokens?.[enemy.id] ? structuredClone(state.map.tokens[enemy.id]) : null;
      const prevTargetId = state.currentTargetId;
      state.combatants.splice(idx, 1);
      if (state.map?.tokens) delete state.map.tokens[enemy.id];
      if (state.currentTargetId === enemy.id) state.currentTargetId = null;
      addLog('DM', `elimina a ${enemy.name} del encuentro`, 'Retirado tras llegar a 0 PG', '✕');
      saveState('all');
      showToast(`${enemy.name} eliminado del encuentro`, '#toast', 6500, {
        label: 'Deshacer',
        onClick: () => {
          const cur = getState();
          if (cur.combatants.some(x => x.id === enemySnap.id)) return;
          cur.combatants.splice(Math.min(idx, cur.combatants.length), 0, enemySnap);
          if (tokenSnap && cur.map?.tokens) cur.map.tokens[enemySnap.id] = tokenSnap;
          if (prevTargetId === enemySnap.id) cur.currentTargetId = prevTargetId;
          saveState('all');
          showToast(`${enemySnap.name} restaurado al encuentro`);
        }
      });
    }
    showNextDefeatedItem();
  });
}
