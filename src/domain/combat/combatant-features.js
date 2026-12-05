import { FEATURE_DESCRIPTIONS } from '../../data/rules/features.js';
import { SPELL_META } from '../../data/rules/spells.js';
import { getLevel } from './combatant-stats.js';

export function hasFeature(c, regex) {
  return [...(c?.features || []), ...(c?.feats || [])].some(f => regex.test(String(f)));
}

export function hasWeaponMasteryAccess(c) {
  return hasFeature(c, /maestr[ií]a con armas|maestro de armas/i);
}

export function hasMellarAccess(c) {
  if (!hasWeaponMasteryAccess(c)) return false;
  return (c?.masteries || []).some(m => /mellar/i.test(m)) &&
    (c?.weapons || []).some(w => /mellar/i.test(w.mastery || ''));
}

export function isLightWeapon(w) {
  return !!w && w.attack != null && (w.tags || []).some(t => /ligera/i.test(t));
}

export function isCrossbowWeapon(w) {
  if (!w) return false;
  return /ballesta/i.test(w.name || '') || (w.tags || []).some(t => /ballesta/i.test(t));
}

export function isLoadingWeapon(w) {
  return !!w && (w.tags || []).some(t => /recarga/i.test(t));
}

export function isThrownWeapon(w) {
  return !!w && (w.tags || []).some(t => /arrojadiza/i.test(t));
}

export function isRangedOnlyWeapon(w) {
  if (!w) return false;
  const tags = (w.tags || []).map(t => t.toLowerCase());
  return (Boolean(w.range) || tags.includes('distancia')) && !tags.includes('cuerpo a cuerpo') && !tags.includes('arrojadiza');
}

export function hasLightWeapons(c) {
  return (c?.weapons || []).some(isLightWeapon);
}

export function hasTwoWeaponFighting(c) {
  return hasFeature(c, /combate con dos armas/i);
}

export function hasCrossbowExpert(c) {
  return hasFeature(c, /experto en ballestas/i);
}

export function hasDualWielder(c) {
  return hasFeature(c, /combatiente con dos armas/i);
}

export function hasSharpshooter(c) {
  return hasFeature(c, /tirador de primera/i);
}

export function hasSpellSniper(c) {
  return hasFeature(c, /lanzador preciso/i);
}

export function canAddOffhandMod(c, weapon) {
  if (hasTwoWeaponFighting(c)) return true;
  return hasCrossbowExpert(c) && isCrossbowWeapon(weapon);
}

export function hasHealingPotion(c) {
  return (c?.weapons || []).some(w => /poci[oó]n de curaci[oó]n/i.test(w.name)) ||
    (c?.equipment || []).some(e => /poci[oó]n de curaci[oó]n/i.test(e));
}

export function hasHuntersMark(c) {
  return hasFeature(c, /enemigo predilecto/i) ||
    (c?.spells?.names || []).some(s => /marca del cazador/i.test(s));
}

export function hasSneakAttack(c) { return hasFeature(c, /ataque furtivo/i); }
export function hasCunningStrike(c) { return hasFeature(c, /golpe astuto/i); }
export function hasAssassinate(c) { return hasFeature(c, /asesinar/i); }
export function hasHalflingLuck(c) { return hasFeature(c, /fortuna de los medianos/i); }
export function hasFiresBurn(c) { return hasFeature(c, /abrasi[oó]n del fuego/i); }
export function hasLargeForm(c) { return hasFeature(c, /forma grande/i); }
export function hasUmbralLeap(c) { return hasFeature(c, /salto emboscador|acechador en la penumbra/i); }
export function hasMoonCircleForms(c) { return hasFeature(c, /formas del c[ií]rculo|c[ií]rculo de la luna/i); }
export function hasWildResurgence(c) { return hasFeature(c, /resurgimiento salvaje/i); }
export function hasFontOfInspiration(c) { return hasFeature(c, /fuente de inspiraci[oó]n/i); }

export function getSneakDiceCount(c) {
  return Math.max(1, Math.ceil(getLevel(c) / 2));
}

export function getRageDamageBonus(c) {
  const lvl = getLevel(c);
  return lvl >= 16 ? 4 : lvl >= 9 ? 3 : 2;
}

export function getFrenzyDiceCount(c) {
  return getRageDamageBonus(c);
}

export function isMeleeStrengthWeapon(w) {
  if (!w || isRangedOnlyWeapon(w)) return false;
  if (w.ability === 'Fue') return true;
  return !(w.tags || []).map(t => t.toLowerCase()).includes('distancia');
}

export function isSneakEligibleWeapon(w) {
  if (!w) return false;
  if (w.range) return true;
  const tags = (w.tags || []).map(t => t.toLowerCase());
  return tags.includes('sutil') || tags.includes('distancia');
}

export function limitedUseKeyFor(name) {
  const n = String(name || '').toLowerCase();
  if (/^furia$/.test(n)) return 'rage';
  if (/inspiración bárdica/.test(n)) return 'bardic-inspiration';
  if (/^forma salvaje$/.test(n)) return 'wild-shape';
  if (/cambio crónico/.test(n)) return 'chronal-shift';
  if (/recuperación arcana/.test(n)) return 'arcane-recovery';
  if (/abrasi[oó]n del fuego/.test(n)) return 'fires-burn';
  if (/emboscador pavoroso|dreadful strike/.test(n)) return 'dreadful-strike';
  if (/marca del cazador|enemigo predilecto/.test(n)) return 'free-hunters-mark';
  if (/forma grande/.test(n)) return 'large-form';
  return null;
}

export function featureActivity(name) {
  const n = String(name || '').toLowerCase();
  if (/^furia$|inspiración bárdica|acción astuta|puntería certera|^forma salvaje$|forma grande/.test(n)) return 'bonus';
  if (/cambio crónico|esquiva asombrosa/.test(n)) return 'reaction';
  if (/compañero salvaje/.test(n)) return 'action';
  return 'passive';
}

export function featureDescription(name, c) {
  const n = String(name || '').toLowerCase();
  if (FEATURE_DESCRIPTIONS[n]) return FEATURE_DESCRIPTIONS[n];
  if (/marca del cazador/.test(n)) return SPELL_META['marca del cazador'].desc;
  return `Rasgo o dote de ${c?.name || 'la ficha'}.`;
}

export function featureHint(name) {
  const n = String(name || '').toLowerCase();
  if (/inspiración bárdica/.test(n)) return 'Acción adicional (18 m): otorga 1d8 a un aliado (se usa al fallar una prueba o en combate).';
  if (/^forma salvaje$/.test(n)) return 'Acción adicional: forma de bestia (Círculo de la Luna: 15 PG temp y CA mín. 17).';
  if (/forma grande/.test(n)) return 'Acción adicional (10 min): talla Grande 2×2 en el mapa, +3 m vel. y Ventaja en FUE.';
  if (/cambio crónico/.test(n)) return 'Reacción (9 m): obliga a repetir ataque, prueba o salvación (gasta 1 uso).';
  if (/esquiva asombrosa/.test(n)) return 'Reacción: reduce a la mitad el daño de un ataque que impactó.';
  if (/compañero salvaje/.test(n)) return 'Acción: gasta 1 uso de Forma salvaje para invocar un familiar.';
  return 'Opción activable de ficha.';
}
