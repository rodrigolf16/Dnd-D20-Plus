import { applySessionLoadout } from '../../domain/combat/session-loadout.js';
import { emitToast, saveState } from '../store/encounter-store.js';
import { addLog } from './combat-log.js';

export function updateCharacterSessionLoadout(c, { masteries, spellNames } = {}, source = 'DM') {
  if (!c) return false;
  applySessionLoadout(c, { masteries, spellNames });

  const parts = [];
  if (Array.isArray(masteries)) {
    parts.push(`Maestrías (${c.masteries.length}): ${c.masteries.join(', ') || 'ninguna'}`);
  }
  if (Array.isArray(spellNames) && c.spells) {
    parts.push(`Conjuros activos (${c.spells.names.length})`);
  }
  const detail = parts.join(' · ') || 'Sin cambios';
  addLog(c.name, `actualiza preparación de sesión (${source})`, detail, '⚙');
  saveState('all');
  emitToast(`⚙ ${c.name}: ${detail}`);
  return true;
}
