import { CONDITIONS_2024, EXHAUSTION_MAX_LEVEL, EXHAUSTION_PENALTY_PER_LEVEL, EXHAUSTION_SPEED_PENALTY_M } from '../../data/rules/conditions.js';
import { getAbilityMod, getLevel } from './combatant-stats.js';
import { hasMoonCircleForms, hasUmbralLeap } from './combatant-features.js';

export function getConditionMeta(name) {
  const clean = String(name || '').replace(/^[^\p{L}]+/u, '').trim();
  for (const [k, meta] of Object.entries(CONDITIONS_2024)) {
    if (clean.toLowerCase().startsWith(k.toLowerCase())) return meta;
  }
  return null;
}

export function hasCondition(c, key) {
  const target = String(key || '').toLowerCase();
  return (c?.conditions || []).some(cond => String(cond).toLowerCase().includes(target));
}

export function isIncapacitated(c) {
  return (c?.conditions || []).some(cond => Boolean(getConditionMeta(cond)?.incapacitates));
}

export function getExhaustionLevel(c) {
  const n = Number(c?.exhaustion) || 0;
  return Math.max(0, Math.min(EXHAUSTION_MAX_LEVEL, n));
}

export function getExhaustionPenalty(c) {
  return -(getExhaustionLevel(c) * EXHAUSTION_PENALTY_PER_LEVEL);
}

export function getEffectiveSpeed(c, round = 1) {
  if (!c) return 0;
  const zeroSpeed = (c.conditions || []).some(cond => Boolean(getConditionMeta(cond)?.speedZero));
  if (zeroSpeed) return 0;
  let speed = Number(c.speed) || 9;
  if (c.largeFormActive) speed += 3;
  if (round === 1 && hasUmbralLeap(c)) speed += 3;
  if (c.slowedByTurn) speed -= 3;
  speed -= getExhaustionLevel(c) * EXHAUSTION_SPEED_PENALTY_M;
  return Math.max(0, Math.round(speed * 10) / 10);
}

export function getEffectiveAc(c) {
  if (!c) return 10;
  let ac = Number(c.ac) || 10;
  if (c.wildShaped && hasMoonCircleForms(c)) {
    const moonMinAc = 13 + Math.max(0, getAbilityMod(c, 'Sab'));
    ac = Math.max(ac, moonMinAc);
  }
  if (hasCondition(c, 'Escudo (+5 CA)')) ac += 5;
  return ac;
}

export function getMoonCircleTempHp(c) {
  return hasMoonCircleForms(c) ? getLevel(c) * 3 : 0;
}

export function getConcentrationDc(damageTaken) {
  const dmg = Math.max(0, Number(damageTaken) || 0);
  return Math.min(30, Math.max(10, Math.floor(dmg / 2)));
}

export function applyTempHpRule(currentTempHp, incomingTempHp) {
  return Math.max(Math.max(0, Number(currentTempHp) || 0), Math.max(0, Number(incomingTempHp) || 0));
}

export function computeDamageApplication(target, rawDamage, opts = {}) {
  const { damageType = '', isCrit = false, nonLethal = false, ignoreResist = false } = opts;
  let dmg = Math.max(0, Math.floor(Number(rawDamage) || 0));
  const dtype = String(damageType || '').toLowerCase();
  const isPhysical = /contundente|perforante|cortante/.test(dtype);
  const resists = (target?.resistances || []).map(r => String(r).toLowerCase());
  const immunities = (target?.immunities || []).map(r => String(r).toLowerCase());
  const vulns = (target?.vulnerabilities || []).map(r => String(r).toLowerCase());
  const hasResist = !ignoreResist && (
    hasCondition(target, 'Petrificado') ||
    (target?.raging && isPhysical) ||
    (dtype && resists.some(r => dtype.includes(r)))
  );
  const hasImmune = dtype && immunities.some(r => dtype.includes(r));
  const hasVuln = dtype && vulns.some(r => dtype.includes(r));

  let modifierNote = '';
  if (hasImmune) {
    dmg = 0;
    modifierNote = 'Inmune (0 daño)';
  } else {
    if (hasResist) {
      dmg = Math.floor(dmg / 2);
      modifierNote = 'Resistencia (½)';
    }
    if (hasVuln) {
      dmg *= 2;
      modifierNote = modifierNote ? `${modifierNote} + Vulnerabilidad (×2)` : 'Vulnerabilidad (×2)';
    }
  }

  const prevHp = Math.max(0, Number(target?.hp) || 0);
  const prevTemp = Math.max(0, Number(target?.tempHp) || 0);
  const maxHp = Math.max(1, Number(target?.maxHp) || 1);

  if (prevHp <= 0 && dmg > 0 && target?.type !== 'enemy') {
    const instantDeath = dmg >= maxHp;
    const failuresAdded = instantDeath ? 3 : (isCrit ? 2 : 1);
    return {
      effectiveDamage: dmg,
      tempAbsorbed: 0,
      hpDamage: 0,
      newHp: 0,
      newTempHp: prevTemp,
      knockedOut: false,
      instantDeath,
      deathSaveFailuresAdded: failuresAdded,
      concentrationDc: 0,
      modifierNote
    };
  }

  const tempAbsorbed = Math.min(prevTemp, dmg);
  const hpDamage = Math.max(0, dmg - tempAbsorbed);
  const newTempHp = prevTemp - tempAbsorbed;
  const overflow = Math.max(0, hpDamage - prevHp);
  const knockedOut = nonLethal && hpDamage >= prevHp && prevHp > 0;
  const newHp = knockedOut ? 1 : Math.max(0, prevHp - hpDamage);
  const instantDeath = !knockedOut && target?.type !== 'enemy' && overflow >= maxHp;

  return {
    effectiveDamage: dmg,
    tempAbsorbed,
    hpDamage,
    newHp,
    newTempHp,
    knockedOut,
    instantDeath,
    deathSaveFailuresAdded: 0,
    concentrationDc: target?.concentration && dmg > 0 ? getConcentrationDc(dmg) : 0,
    modifierNote
  };
}

export function resolveDeathSaveRoll(deathSaves, roll) {
  const ds = {
    successes: Number(deathSaves?.successes) || 0,
    failures: Number(deathSaves?.failures) || 0,
    stable: Boolean(deathSaves?.stable)
  };
  const d20 = Number(roll);
  if (d20 === 20) {
    return { successes: 0, failures: 0, stable: false, revived: true, dead: false, note: '¡20 natural! Recupera 1 PG y vuelve consciente.' };
  }
  if (d20 === 1) {
    ds.failures = Math.min(3, ds.failures + 2);
    return { ...ds, revived: false, dead: ds.failures >= 3, note: '1 natural: cuenta como 2 fallos de salvación de muerte.' };
  }
  if (d20 >= 10) {
    ds.successes = Math.min(3, ds.successes + 1);
    ds.stable = ds.successes >= 3;
    return { ...ds, revived: false, dead: false, note: ds.stable ? '3 éxitos: personaje estabilizado.' : `Éxito (${ds.successes}/3).` };
  }
  ds.failures = Math.min(3, ds.failures + 1);
  return { ...ds, revived: false, dead: ds.failures >= 3, note: ds.failures >= 3 ? '3 fallos: personaje muerto.' : `Fallo (${ds.failures}/3).` };
}
