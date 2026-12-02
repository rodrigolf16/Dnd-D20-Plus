import { STANDARD_ACTIONS, UNARMED_MODES } from '../../data/rules/actions.js';
import { formatMeters, signed } from '../../domain/shared/formatters.js';
import { getAbilityMod, getSkillBonus } from '../../domain/combat/combatant-stats.js';
import { canAddOffhandMod, hasDualWielder, hasMellarAccess, hasSharpshooter } from '../../domain/combat/combatant-features.js';
import { getConditionMeta } from '../../domain/combat/condition-rules.js';
import { formatWeaponRangeLabel, getWeaponRangeSpec, stripPositiveDamageMod } from '../../domain/combat/attack-rules.js';
import { isWeaponMasteryActive } from '../../domain/combat/session-loadout.js';
import { canCastInCurrentForm, getSpellMeta, spellActionType } from '../../domain/combat/spell-rules.js';
import { isWeaponEquipped } from './inventory-store.js';
import { buildBonusMoves, buildReactionMoves } from './turn-bonus-builder.js';

export function evaluateMobileAttackConditions(c, weapon, selectedTarget) {
  const adv = [];
  const disadv = [];
  (c.conditions || []).forEach(cond => {
    const meta = getConditionMeta(cond);
    if (meta?.invisible || /invisible/i.test(cond)) adv.push('Invisible');
    if (meta?.attacksByDisadv) disadv.push(meta.id);
  });
  if (c.turnRecklessActive) adv.push('Ataque temerario');
  if (c.steadyAimActive) adv.push('Puntería certera');
  if (c.vexTargetId && selectedTarget?.id && c.vexTargetId === selectedTarget.id) adv.push('Molestar activo');

  const spec = getWeaponRangeSpec(weapon);
  const d = selectedTarget?.distanceM ?? null;
  if (d != null && spec.isRanged && !(spec.isMelee && d <= spec.reach) && d > spec.normalRange && d <= spec.longRange && !hasSharpshooter(c)) {
    disadv.push('Rango largo');
  }
  (selectedTarget?.conditions || []).forEach(cond => {
    const meta = getConditionMeta(cond);
    if (meta?.attacksAgainstAdv) adv.push(`Objetivo ${meta.id}`);
    if (meta?.prone && d != null) {
      if (d <= 1.5) adv.push('Objetivo Derribado (≤1,5 m)');
      else disadv.push('Objetivo Derribado (>1,5 m)');
    }
  });
  const netMode = (adv.length && disadv.length) ? 'normal' : adv.length ? 'advantage' : disadv.length ? 'disadvantage' : 'normal';
  return { adv, disadv, netMode };
}

function weaponRangeHint(w, selectedTarget, condEval) {
  const label = formatWeaponRangeLabel(w);
  let text = label;
  let badge = '';
  if (selectedTarget && selectedTarget.distanceM != null) {
    const s = getWeaponRangeSpec(w);
    const d = selectedTarget.distanceM;
    if (selectedTarget.lineBlocked) { text = `${label} · 🧱 Pared`; badge = 'out'; }
    else if (s.isMelee && d <= s.reach) { text = `✅ ${formatMeters(d, true)} m (CaC)`; badge = 'ok'; }
    else if (s.isRanged && d <= s.normalRange) { text = `✅ ${formatMeters(d, true)} m`; badge = 'ok'; }
    else if (s.isRanged && d <= s.longRange) { text = `⚠ ${formatMeters(d, true)} m (largo)`; badge = 'warn'; }
    else { text = `⛔ ${formatMeters(d, true)} m (lejos)`; badge = 'out'; }
  }
  if (condEval.netMode === 'advantage') text += ` · ▲ Ventaja (${condEval.adv[0]})`;
  else if (condEval.netMode === 'disadvantage') text += ` · ▼ Desvent. (${condEval.disadv[0]})`;
  return { text, badge };
}

export function buildTurnMoveCatalog(c, res, selectedTarget = null) {
  const canAttack = res.action || (res.attackSequenceOpen && res.attacksRemaining > 0);
  const hasMellar = hasMellarAccess(c);
  const nickBlockedByOffhand = res.offhandUsed && !hasDualWielder(c);
  const canNick = hasMellar && !res.nickUsed && !nickBlockedByOffhand && (res.lightAttackMade || res.baseAttackMade);
  const allAttackWeapons = (c.weapons || []).filter(w => !w.consumable && w.attack != null);
  const equippedWeapons = allAttackWeapons.filter(w => isWeaponEquipped(c, w));

  const weapons = equippedWeapons.map(w => {
    const condEval = evaluateMobileAttackConditions(c, w, selectedTarget);
    const rh = weaponRangeHint(w, selectedTarget, condEval);
    return {
      id: `atk-${w.name}`,
      kind: 'attack',
      attackMode: 'normal',
      resourceKind: 'action',
      icon: w.range ? '🏹' : '⚔',
      title: w.name,
      weaponName: w.name,
      weapon: w,
      autoRollMode: condEval.netMode,
      condEval,
      rangeBadge: rh.badge,
      costLabel: res.maxAttacks > 1 ? `Acción (${res.attacksRemaining}/${res.maxAttacks})` : '1 Acción',
      preview: `d20 ${signed(w.attack)} · ${w.damage}`,
      desc: `${rh.text}${isWeaponMasteryActive(c, w) ? ` · ★ ${w.mastery}` : ''}`,
      available: canAttack
    };
  });

  if (hasMellar) {
    const nickWeapon = equippedWeapons.find(w => /mellar/i.test(w.mastery || '')) || equippedWeapons[0];
    if (nickWeapon) {
      const keepMod = canAddOffhandMod(c, nickWeapon);
      const nickDmg = keepMod ? nickWeapon.damage : stripPositiveDamageMod(nickWeapon.damage);
      const condEval = evaluateMobileAttackConditions(c, nickWeapon, selectedTarget);
      weapons.push({
        id: 'atk-nick', kind: 'attack', attackMode: 'nick', resourceKind: 'action', icon: '⚡',
        title: `Mellar · ${nickWeapon.name}`, weaponName: nickWeapon.name, weapon: nickWeapon,
        autoRollMode: condEval.netMode, condEval, costLabel: 'Gratis (Mellar)',
        preview: `d20 ${signed(nickWeapon.attack)} · ${nickDmg}`,
        desc: nickBlockedByOffhand ? 'Ya usaste mano secundaria este turno (p. 214).'
          : (res.lightAttackMade || res.baseAttackMade) ? `Sin Adicional (${keepMod ? 'con mod.' : 'sin mod. positivo'}).`
          : 'Primero atacá con un arma Ligera para habilitar Mellar.',
        available: canNick
      });
    }
  }

  const spells = (c.spells?.names || [])
    .filter(name => ['action', 'bonus'].includes(spellActionType(name, c)) && !/marca del cazador/i.test(name))
    .map(name => {
      const meta = getSpellMeta(name);
      const actType = spellActionType(name, c);
      const isCantrip = meta.level === 0;
      const formCheck = canCastInCurrentForm(c, name);
      const slotBlocked = !isCantrip && res.spellSlotSpent;
      const resOk = actType === 'bonus' ? res.bonus : res.action;
      return {
        id: `spell-${name}`, kind: 'spell', spellName: name, spendsSlot: !isCantrip, resourceKind: actType,
        icon: '✧', title: `${name}${meta.concentration ? ' ◎' : ''}`,
        costLabel: actType === 'bonus' ? 'Adicional' : '1 Acción',
        preview: meta.damage ? meta.damage : meta.heal ? `Cura ${meta.heal}` : (isCantrip ? 'Truco' : `Nv.${meta.level}`),
        desc: !formCheck.allowed ? formCheck.reason : slotBlocked ? 'Espacio 1/turno usado (solo trucos/gratis).' : `${meta.range ? `${meta.range} m` : 'Lanzador'} · ${meta.desc}`,
        available: formCheck.allowed && !slotBlocked && resOk
      };
    });

  const bonus = buildBonusMoves(c, res, equippedWeapons.length ? equippedWeapons : allAttackWeapons);
  const reactions = buildReactionMoves(c, res, equippedWeapons.length ? equippedWeapons : allAttackWeapons);
  const stealth = getSkillBonus(c, 'Sigilo') ?? getAbilityMod(c, 'Des');
  const standard = [
    ...UNARMED_MODES.map(u => ({
      id: `unarmed-${u.id}`, kind: 'standard', standardId: `unarmed-${u.id}`, resourceKind: 'action',
      icon: '👊', title: `Sin armas: ${u.name}`, costLabel: '1 Acción', preview: '1,5 m', desc: u.short, available: canAttack
    })),
    ...STANDARD_ACTIONS.map(act => ({
      id: act.id, kind: 'standard', standardId: act.id, resourceKind: 'action', icon: act.icon, title: act.name,
      costLabel: '1 Acción', preview: act.diceKind === 'stealth' ? `1×d20 ${signed(stealth)}` : act.meta, desc: act.short, available: res.action
    }))
  ];

  return { weapons, spells, bonus, reactions, standard };
}
