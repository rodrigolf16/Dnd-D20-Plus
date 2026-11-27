import { analyzeDiceExpressions } from '../../domain/dice/dice-analyzer.js';
import { getLevel } from '../../domain/combat/combatant-stats.js';
import {
  canAddOffhandMod,
  getFrenzyDiceCount,
  getRageDamageBonus,
  getSneakDiceCount,
  hasAssassinate,
  isMeleeStrengthWeapon,
  isSneakEligibleWeapon
} from '../../domain/combat/combatant-features.js';
import { stripPositiveDamageMod } from '../../domain/combat/attack-rules.js';
import { getState } from '../store/encounter-store.js';
import { useCounter } from './class-actions.js';

export function buildDamageSpec(c, weapon, target, flags = {}) {
  const isSecondary = flags.attackMode === 'offhand' || flags.attackMode === 'nick' || flags.attackMode === 'cleave';
  const keepMod = flags.attackMode === 'cleave' ? false : (!isSecondary || canAddOffhandMod(c, weapon));
  const baseFormula = keepMod ? weapon.damage : stripPositiveDamageMod(weapon.damage);
  const terms = [baseFormula];
  const tags = [`${weapon.name} (${baseFormula}${!keepMod ? ' · sin mod.' : ''})`];
  const round = getState()?.round || 1;

  const markExtra = Boolean(target && c.markedTargetId === target.id);
  const dreadExtra = Boolean(!c.turnDreadUsed && flags.dread && (useCounter('dreadful-strike', c)?.remaining || 0) > 0);
  const sneakExtra = Boolean(!c.turnSneakUsed && flags.sneak && isSneakEligibleWeapon(weapon));
  const cunningStrike = sneakExtra && flags.cunningStrike && flags.cunningStrike !== 'none' ? flags.cunningStrike : 'none';
  const assassinateExtra = Boolean(sneakExtra && round === 1 && hasAssassinate(c));
  const rageExtra = Boolean(flags.rage && isMeleeStrengthWeapon(weapon));
  const frenzyExtra = Boolean(!c.turnFrenzyUsed && flags.frenzy && c.raging && (flags.reckless || c.turnRecklessActive) && isMeleeStrengthWeapon(weapon));
  const firesBurnExtra = Boolean(!c.turnFiresBurnUsed && flags.firesBurn && (useCounter('fires-burn', c)?.remaining || 0) > 0);
  const critical = Boolean(flags.critical);

  if (markExtra) { terms.push('1d6'); tags.push('Marca +1d6 fuerza'); }
  if (dreadExtra) { terms.push('2d6'); tags.push('Emboscador +2d6 psíquico'); }
  if (sneakExtra) {
    const netDice = Math.max(0, getSneakDiceCount(c) - (cunningStrike !== 'none' ? 1 : 0));
    if (netDice > 0) {
      terms.push(`${netDice}d6`);
      tags.push(`Furtivo +${netDice}d6${cunningStrike !== 'none' ? ` (Golpe astuto: ${cunningStrike})` : ''}`);
    }
    if (assassinateExtra) {
      const lvl = getLevel(c);
      terms.push(String(lvl));
      tags.push(`Asesinar R1 +${lvl}`);
    }
  }
  if (rageExtra) { const r = getRageDamageBonus(c); terms.push(String(r)); tags.push(`Furia +${r}`); }
  if (frenzyExtra) { const fd = getFrenzyDiceCount(c); terms.push(`${fd}d6`); tags.push(`Frenesí +${fd}d6`); }
  if (firesBurnExtra) { terms.push('1d10'); tags.push('Abrasión fuego +1d10'); }

  const info = analyzeDiceExpressions(terms, critical);
  return {
    ...info,
    tags,
    keepMod,
    markExtra,
    dreadExtra,
    sneakExtra,
    cunningStrike,
    assassinateExtra,
    rageExtra,
    frenzyExtra,
    firesBurnExtra,
    critical
  };
}
