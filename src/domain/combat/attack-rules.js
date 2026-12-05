import { getAbilityMod, getProficiencyBonus } from './combatant-stats.js';
import {
  canAddOffhandMod,
  hasDualWielder,
  hasMellarAccess,
  hasWeaponMasteryAccess,
  isLightWeapon,
  isRangedOnlyWeapon,
  isThrownWeapon
} from './combatant-features.js';

export function getWeaponRangeSpec(w) {
  if (!w) return { isMelee: true, isRanged: false, isThrown: false, reach: 1.5, normalRange: 0, longRange: 0 };
  const tags = (w.tags || []).map(t => String(t).toLowerCase());
  const isThrown = isThrownWeapon(w) || (Number(w.normalRange) > 0 && (Number(w.reach) > 0 || tags.includes('cuerpo a cuerpo')));
  const rangedOnly = isRangedOnlyWeapon(w);
  const hasReachProp = tags.includes('alcance') || /l[aá]tigo|alabarda|guja|pica/i.test(w.name || '');
  const reach = rangedOnly ? 0 : (Number(w.reach) || (hasReachProp ? 3 : 1.5));
  let normalRange = Number(w.normalRange) || 0;
  let longRange = Number(w.longRange) || 0;
  if (!normalRange && (rangedOnly || isThrown)) {
    if (/arco largo/i.test(w.name || '')) { normalRange = 45; longRange = 180; }
    else if (/ballesta pesada/i.test(w.name || '')) { normalRange = 30; longRange = 120; }
    else if (/arco corto|ballesta ligera/i.test(w.name || '')) { normalRange = 24; longRange = 96; }
    else if (/jabalina|ballesta de mano|honda|ondha/i.test(w.name || '')) { normalRange = 9; longRange = 36; }
    else { normalRange = 6; longRange = 18; }
  }
  return {
    isMelee: !rangedOnly,
    isRanged: rangedOnly || isThrown,
    isThrown,
    reach,
    normalRange,
    longRange
  };
}

export function formatWeaponRangeLabel(w) {
  const s = getWeaponRangeSpec(w);
  if (s.isMelee && s.isThrown) return `CaC ${s.reach} m · Arr. ${s.normalRange}/${s.longRange} m`;
  if (s.isMelee) return `Alcance ${s.reach} m`;
  return `${s.normalRange}/${s.longRange} m`;
}

export function stripPositiveDamageMod(formula) {
  const str = String(formula || '').trim();
  return str.replace(/\s*\+\s*\d+(?!\s*d)/gi, '').trim() || str;
}

export function getWeaponAbilityMod(attacker, weapon) {
  const ab = weapon?.ability || (weapon?.range ? 'Des' : 'Fue');
  if ((weapon?.tags || []).some(t => /sutil/i.test(t))) {
    return Math.max(getAbilityMod(attacker, 'Fue'), getAbilityMod(attacker, 'Des'));
  }
  return getAbilityMod(attacker, ab);
}

export function canUseNickAttack(attacker) {
  if (!hasMellarAccess(attacker)) {
    return { allowed: false, reason: 'No dominas la maestría Mellar con un arma ligera.', keepMod: false };
  }
  if (!attacker.turnLightAttackMade && !attacker.turnBaseAttackMade) {
    return { allowed: false, reason: 'Primero realiza un ataque con un arma Ligera en tu Acción Atacar.', keepMod: false };
  }
  if (attacker.turnNickUsed) {
    return { allowed: false, reason: 'Ya usaste el ataque extra de Mellar este turno (máx. 1/turno, p. 214).', keepMod: false };
  }
  if (attacker.turnOffhandUsed && !hasDualWielder(attacker)) {
    return { allowed: false, reason: 'Ya usaste tu ataque extra de arma Ligera este turno (p. 214).', keepMod: false };
  }
  return { allowed: true, reason: '', keepMod: canAddOffhandMod(attacker, null) };
}

export function canUseOffhandAttack(attacker, weapon = null) {
  if (!attacker?.turnState?.bonus) {
    return { allowed: false, reason: 'Ya gastaste tu Acción adicional este turno.', keepMod: false };
  }
  if (!attacker.turnLightAttackMade) {
    return { allowed: false, reason: 'Regla Ligera (p. 214): primero debes atacar con un arma Ligera en tu Acción Atacar.', keepMod: false };
  }
  if (attacker.turnOffhandUsed) {
    return { allowed: false, reason: 'Ya hiciste tu ataque con mano secundaria este turno.', keepMod: false };
  }
  if (attacker.turnNickUsed && !hasDualWielder(attacker)) {
    return { allowed: false, reason: 'Mellar ya usó tu ataque extra de arma Ligera este turno (p. 214).', keepMod: false };
  }
  if (weapon && !isLightWeapon(weapon)) {
    return { allowed: false, reason: 'El ataque secundario requiere un arma con la propiedad Ligera.', keepMod: false };
  }
  const keepMod = canAddOffhandMod(attacker, weapon);
  return { allowed: true, reason: '', keepMod };
}

export function getMasterySaveDc(attacker, weapon) {
  return 8 + getProficiencyBonus(attacker) + getWeaponAbilityMod(attacker, weapon);
}

export function getUnarmedSaveDc(attacker) {
  return 8 + getProficiencyBonus(attacker) + getAbilityMod(attacker, 'Fue');
}

export function getCunningStrikeDc(attacker) {
  return 8 + getProficiencyBonus(attacker) + getAbilityMod(attacker, 'Des');
}

export function getMasteryEffectOnOutcome(attacker, weapon, target, hit, dealtDamage = 0) {
  const mastery = String(weapon?.mastery || '').toLowerCase();
  if (!mastery) return null;
  const known = (attacker?.masteries || []).map(m => m.toLowerCase());
  if (attacker?.type !== 'enemy' && (!hasWeaponMasteryAccess(attacker) || !known.includes(mastery))) return null;

  if (mastery === 'rozar' && !hit) {
    const grazeDmg = Math.max(0, getWeaponAbilityMod(attacker, weapon));
    return grazeDmg > 0
      ? { mastery: 'Rozar', type: 'graze_damage', damage: grazeDmg, summary: `Rozar (fallo): inflige ${grazeDmg} daño (${weapon.type || 'arma'}).` }
      : null;
  }
  if (!hit) return null;
  if (mastery === 'molestar' && dealtDamage > 0) {
    return { mastery: 'Molestar', type: 'vex', summary: `Molestar: ganas Ventaja en tu próximo ataque vs. ${target?.name || 'objetivo'}.` };
  }
  if (mastery === 'empujar') {
    return { mastery: 'Empujar', type: 'push', meters: 3, summary: `Empujar: puedes empujar a ${target?.name || 'objetivo'} hasta 3 m en el mapa.` };
  }
  if (mastery === 'derribar') {
    const dc = getMasterySaveDc(attacker, weapon);
    return { mastery: 'Derribar', type: 'topple', dc, summary: `Derribar: ${target?.name || 'objetivo'} hace salv. CON CD ${dc} o cae Derribado.` };
  }
  if (mastery === 'ralentizar' && dealtDamage > 0) {
    return { mastery: 'Ralentizar', type: 'slow', meters: 3, summary: `Ralentizar: ${target?.name || 'objetivo'} pierde -3 m de velocidad hasta tu próximo turno.` };
  }
  if (mastery === 'debilitar') {
    return { mastery: 'Debilitar', type: 'sap', summary: `Debilitar: ${target?.name || 'objetivo'} tiene Desventaja en su próximo ataque.` };
  }
  if (mastery === 'hender' && !attacker.turnCleaveUsed) {
    return { mastery: 'Hender', type: 'cleave', summary: 'Hender: puedes hacer 1 ataque extra a otra criatura a ≤1,5 m (sin mod. positivo al daño).' };
  }
  return null;
}
