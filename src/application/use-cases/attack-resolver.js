import { signed } from '../../domain/shared/formatters.js';
import {
  hasCrossbowExpert,
  hasHalflingLuck,
  hasMellarAccess,
  isCrossbowWeapon,
  isLightWeapon,
  isLoadingWeapon
} from '../../domain/combat/combatant-features.js';
import {
  canUseNickAttack,
  canUseOffhandAttack,
  getCunningStrikeDc,
  getMasteryEffectOnOutcome
} from '../../domain/combat/attack-rules.js';
import { getEffectiveAc } from '../../domain/combat/condition-rules.js';
import { getCoverAcBonus } from '../../domain/map/distance-tactics.js';
import { emitToast, saveState } from '../store/encounter-store.js';
import { addLog } from './combat-log.js';
import { useCounter } from './class-actions.js';
import { adjustHp } from './hp-actions.js';
import { pushTokenAway } from './map-actions.js';
import { requestSavingThrow } from './save-prompt-actions.js';
import { buildDamageSpec } from './damage-spec-builder.js';

export { buildDamageSpec };

export function resolveAttackAction({
  c, actionName, attackMode, weapon, target, flags = {},
  d20Raw = '', dmgRaw = '', atkFormulaLabel = '', cover = 'none', nonLethal = false
}) {
  if (!weapon) { emitToast('Selecciona un arma'); return false; }

  if (attackMode === 'offhand') {
    const check = canUseOffhandAttack(c, weapon);
    if (!check.allowed) { emitToast(check.reason); return false; }
    c.turnState.bonus = false;
    c.turnOffhandUsed = true;
  } else if (attackMode === 'nick') {
    const check = canUseNickAttack(c);
    if (!check.allowed) { emitToast(check.reason); return false; }
    c.turnNickUsed = true;
  } else if (attackMode === 'cleave') {
    c.turnCleaveUsed = true;
  } else if (attackMode === 'opportunity') {
    c.turnState.reaction = false;
  } else {
    if (isLoadingWeapon(weapon) && c.turnLoadingUsed && !(hasCrossbowExpert(c) && isCrossbowWeapon(weapon))) {
      emitToast(`${weapon.name} tiene Recarga: máx. 1 disparo por acción (p. 214).`);
      return false;
    }
    c.turnState.action = false;
    c.attackSequenceOpen = true;
    c.turnAttacksRemaining = Math.max(0, (c.turnAttacksRemaining ?? 1) - 1);
    c.turnBaseAttackMade = true;
    if (isLightWeapon(weapon)) c.turnLightAttackMade = true;
    if (isLoadingWeapon(weapon)) c.turnLoadingUsed = true;
  }

  if (c.turnAttacksRemaining <= 0 && (!hasMellarAccess(c) || c.turnNickUsed)) c.attackSequenceOpen = false;
  if (flags.recklessActive && !c.turnRecklessActive) { c.turnRecklessActive = true; c.recklessUntilTurn = true; }
  if (c.steadyAimActive) c.steadyAimActive = false;

  const dmgSpec = buildDamageSpec(c, weapon, target, { ...flags, attackMode });
  const hasD20 = d20Raw !== '' && Number.isFinite(Number(d20Raw));
  const hasDmg = dmgRaw !== '' && Number.isFinite(Number(dmgRaw));
  const d20Val = hasD20 ? Number(d20Raw) : null;
  const dmgVal = hasDmg ? Math.max(0, Number(dmgRaw)) : null;

  if (d20Val === 1 && hasHalflingLuck(c)) {
    emitToast('🍀 Fortuna de los medianos: ¡sacaste 1 natural, puedes repetir ese d20!');
  }

  const coverBonus = getCoverAcBonus(cover);
  const targetAc = getEffectiveAc(target) + coverBonus;
  const isCrit = Boolean(flags.critical || d20Val === 20);
  const didHit = (hasDmg && dmgVal > 0)
    ? true
    : (hasD20 ? (d20Val === 20 || (d20Val !== 1 && d20Val + weapon.attack >= targetAc)) : false);

  if (c.vexTargetId && target && c.vexTargetId === target.id) c.vexTargetId = null;

  const notes = [];
  if (didHit) {
    if (dmgSpec.dreadExtra) {
      c.turnDreadUsed = true;
      const counter = useCounter('dreadful-strike', c);
      if (counter && counter.remaining > 0) counter.remaining -= 1;
    }
    if (dmgSpec.sneakExtra) {
      c.turnSneakUsed = true;
      if (dmgSpec.cunningStrike !== 'none') {
        const dc = getCunningStrikeDc(c);
        notes.push(`Golpe astuto (${dmgSpec.cunningStrike}${dmgSpec.cunningStrike !== 'withdraw' ? ` CD ${dc}` : ''})`);
      }
    }
    if (dmgSpec.frenzyExtra) c.turnFrenzyUsed = true;
    if (dmgSpec.firesBurnExtra) {
      c.turnFiresBurnUsed = true;
      const counter = useCounter('fires-burn', c);
      if (counter && counter.remaining > 0) counter.remaining -= 1;
    }
  }

  const masteryEffect = getMasteryEffectOnOutcome(c, weapon, target, didHit, dmgVal || 1);
  if (masteryEffect) {
    notes.push(masteryEffect.summary);
    if (masteryEffect.type === 'vex' && target) c.vexTargetId = target.id;
    if (masteryEffect.type === 'slow' && target) {
      target.slowedByTurn = true;
      if (!target.conditions.includes('Ralentizado (-3 m)')) target.conditions.push('Ralentizado (-3 m)');
    }
    if (masteryEffect.type === 'sap' && target) {
      target.sappedByTurn = true;
      if (!target.conditions.includes('Debilitado')) target.conditions.push('Debilitado');
    }
    if (masteryEffect.type === 'push' && target && flags.applyPush !== false) {
      pushTokenAway(c.id, target.id, masteryEffect.meters || 3);
    }
    if (masteryEffect.type === 'topple' && target) {
      requestSavingThrow({
        target,
        ability: 'Con',
        dc: masteryEffect.dc,
        sourceName: `Derribar · ${weapon.name} (${c.name})`,
        effectNote: 'Si falla cae Derribado (PHB 2024).'
      });
    }
  }

  const atkPart = hasD20
    ? `d20 (${d20Val}) ${signed(weapon.attack)} = ${d20Val + weapon.attack} vs CA ${targetAc}${coverBonus ? ` (+${coverBonus} cob.)` : ''}`
    : atkFormulaLabel;
  const dmgPart = hasDmg ? `Daño físico: ${dmgVal} (${dmgSpec.formula})` : `Dados: ${dmgSpec.formula}`;
  const extraTxt = notes.length ? ` · ${notes.join(' · ')}` : '';

  if (hasDmg && dmgVal > 0 && target) {
    addLog(c.name, `impacta a ${target.name} con ${weapon.name}`, `${atkPart} · ${dmgPart}${extraTxt}`, '⚔');
    adjustHp(target, -dmgVal, `${weapon.name} (${c.name})`, { damageType: weapon.type || '', isCrit, nonLethal, killerName: c.name });
  } else if (hasD20 && !didHit) {
    if (masteryEffect?.type === 'graze_damage' && target) {
      addLog(c.name, `falla con ${weapon.name}, pero aplica Rozar`, `${atkPart} · ${masteryEffect.summary}`, '⚔');
      adjustHp(target, -masteryEffect.damage, `Rozar · ${weapon.name} (${c.name})`, { damageType: weapon.type || '', killerName: c.name });
    } else {
      addLog(c.name, `falla el ataque con ${weapon.name}`, `${target ? `${target.name} · ` : ''}${atkPart}`, '◌');
      emitToast(`Fallo registrado (${atkPart})`);
    }
  } else {
    addLog(c.name, `realiza ${actionName} (${weapon.name}${target ? ` → ${target.name}` : ''})`, `${atkPart} · ${dmgPart}${extraTxt}`, '⚔');
    emitToast(`Ataque registrado (${weapon.name})${extraTxt}`);
  }

  saveState('all');
  return true;
}
