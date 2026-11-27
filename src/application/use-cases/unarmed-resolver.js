import { getAbilityMod } from '../../domain/combat/combatant-stats.js';
import { getUnarmedSaveDc } from '../../domain/combat/attack-rules.js';
import { emitToast, saveState } from '../store/encounter-store.js';
import { addLog } from './combat-log.js';
import { adjustHp } from './hp-actions.js';
import { pushTokenAway } from './map-actions.js';

export function resolveUnarmedAction({ c, mode = 'damage', target, d20Raw = '', dmgRaw = '', shoveChoice = 'push' }) {
  c.turnState.action = false;
  c.turnAttacksRemaining = Math.max(0, (c.turnAttacksRemaining ?? 1) - 1);
  c.turnBaseAttackMade = true;
  const dc = getUnarmedSaveDc(c);
  if (mode === 'grapple' && target) {
    if (!target.conditions.includes('Agarrado')) target.conditions.push('Agarrado');
    addLog(c.name, `Ataque sin armas: Agarre → ${target.name}`, `Salv. FUE/DES CD ${dc} · Agarrado (p. 362)`, '✊');
    emitToast(`${target.name} Agarrado (CD ${dc})`);
  } else if (mode === 'shove' && target) {
    if (shoveChoice === 'prone') {
      if (!target.conditions.includes('Derribado')) target.conditions.push('Derribado');
      addLog(c.name, `Ataque sin armas: Empujón (Derribar) → ${target.name}`, `Salv. FUE/DES CD ${dc} · Derribado`, '⬇');
      emitToast(`${target.name} Derribado (CD ${dc})`);
    } else {
      pushTokenAway(c.id, target.id, 1.5);
      addLog(c.name, `Ataque sin armas: Empujón (1,5 m) → ${target.name}`, `Salv. FUE/DES CD ${dc} · Empujado 1,5 m`, '↔');
      emitToast(`${target.name} empujado 1,5 m`);
    }
  } else {
    const dmg = dmgRaw !== '' && Number.isFinite(Number(dmgRaw)) ? Math.max(0, Number(dmgRaw)) : Math.max(1, 1 + getAbilityMod(c, 'Fue'));
    addLog(c.name, `Ataque sin armas${target ? ` → ${target.name}` : ''}`, `${d20Raw ? `d20 (${d20Raw}) · ` : ''}Daño: ${dmg} contundente`, '👊');
    if (target && dmg > 0) adjustHp(target, -dmg, `Ataque sin armas (${c.name})`, { damageType: 'contundente' });
  }
  saveState('all');
  return true;
}
