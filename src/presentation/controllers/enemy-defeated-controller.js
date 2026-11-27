import { byId, emitToast, getState, saveState, subscribeEnemyDefeated } from '../../application/store/encounter-store.js';
import { addLog } from '../../application/use-cases/combat-log.js';
import { $, closeDialog, openDialog } from '../shared/dom.js';

let currentDefeatedId = null;

export function initEnemyDefeatedPrompt() {
  const dlg = $('#enemyDefeatedDialog');
  if (!dlg) return;

  subscribeEnemyDefeated(({ enemyId, enemyName, killerName }) => {
    currentDefeatedId = enemyId;
    const msg = $('#enemyDefeatedMsg');
    if (msg) {
      msg.textContent = `«${enemyName}» fue eliminado por ${killerName}. ¿Deseas quitarlo del mapa?`;
    }
    openDialog(dlg);
  });

  $('#enemyKeepDownedBtn')?.addEventListener('click', () => {
    currentDefeatedId = null;
    closeDialog(dlg);
    emitToast('El enemigo permanece caído en el mapa (puedes quitarlo manualmente después)');
  });

  $('#enemyMoveToReserveBtn')?.addEventListener('click', () => {
    const state = getState();
    const enemy = currentDefeatedId ? byId(currentDefeatedId) : null;
    const tok = enemy ? state.map?.tokens?.[enemy.id] : null;
    if (enemy && tok) {
      tok.staged = true;
      tok.hidden = true;
      addLog('DM', `retira a ${enemy.name} del mapa`, 'Movido a la reserva de enemigos', '◌');
      saveState('all');
      emitToast(`${enemy.name} quitado del mapa`);
    }
    currentDefeatedId = null;
    closeDialog(dlg);
  });

  $('#enemyRemoveEncounterBtn')?.addEventListener('click', () => {
    const state = getState();
    const enemy = currentDefeatedId ? byId(currentDefeatedId) : null;
    if (enemy) {
      state.combatants = state.combatants.filter(x => x.id !== enemy.id);
      if (state.map?.tokens) delete state.map.tokens[enemy.id];
      if (state.currentTargetId === enemy.id) state.currentTargetId = null;
      addLog('DM', `elimina a ${enemy.name} del encuentro`, 'Retirado manualmente tras caer a 0 PG', '✕');
      saveState('all');
      emitToast(`${enemy.name} eliminado del encuentro`);
    }
    currentDefeatedId = null;
    closeDialog(dlg);
  });
}
