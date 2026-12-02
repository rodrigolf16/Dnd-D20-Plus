import { MASTERY_DESCRIPTIONS } from '../../data/rules/actions.js';
import { CLASS_SPELL_LISTS_2024, WEAPON_MASTERY_NAMES } from '../../data/rules/class-spell-lists.js';
import { normalizeText } from '../shared/formatters.js';
import { getLevel } from './combatant-stats.js';
import { detectCombatantClasses } from './class-capabilities.js';
import { hasFeature, hasWeaponMasteryAccess } from './combatant-features.js';
import { getSpellMeta, getSpellSlotEntries } from './spell-rules.js';

function getPrimaryClassId(c) {
  return detectCombatantClasses(c)[0]?.id || '';
}

export function getMaxWeaponMasteries(c) {
  if (!hasWeaponMasteryAccess(c)) return 0;
  const lvl = getLevel(c);
  const cls = getPrimaryClassId(c);
  let count = 0;
  if (cls === 'guerrero') count = lvl >= 16 ? 6 : lvl >= 10 ? 5 : lvl >= 4 ? 4 : 3;
  else if (cls === 'barbaro') count = lvl >= 10 ? 4 : lvl >= 4 ? 3 : 2;
  else if (['explorador', 'picaro', 'paladin'].includes(cls)) count = 2;
  if (hasFeature(c, /maestro de armas/i)) count += 1;
  return Math.max(1, count || (c?.masteries?.length || 1));
}

export function isWeaponMasteryActive(c, weapon) {
  if (!weapon?.mastery || !hasWeaponMasteryAccess(c)) return false;
  const target = normalizeText(weapon.mastery);
  return (c?.masteries || []).some(m => normalizeText(m) === target);
}

export function getAvailableMasteriesForCharacter(c) {
  if (!c) return [];
  const byKey = new Map();
  const add = (rawName, weaponName = '', fromSheet = false) => {
    const clean = String(rawName || '').trim();
    if (!clean) return;
    const key = normalizeText(clean);
    const canonical = WEAPON_MASTERY_NAMES.find(n => normalizeText(n) === key) || clean;
    const cur = byKey.get(key) || {
      name: canonical,
      weapons: [],
      fromSheet: false,
      desc: MASTERY_DESCRIPTIONS[key] || `Propiedad de maestría: ${canonical}.`
    };
    if (weaponName && !cur.weapons.includes(weaponName)) cur.weapons.push(weaponName);
    if (fromSheet) cur.fromSheet = true;
    byKey.set(key, cur);
  };

  (c.weapons || []).forEach(w => { if (w?.mastery) add(w.mastery, w.name, true); });
  (c.availableMasteries || []).forEach(m => add(m, '', true));
  (c.masteries || []).forEach(m => add(m, '', true));

  const hasMartial = (c.proficiencies || []).some(p => /marcial/i.test(p))
    || ['guerrero', 'barbaro', 'explorador', 'paladin'].includes(getPrimaryClassId(c));
  if (hasMartial || hasWeaponMasteryAccess(c)) {
    WEAPON_MASTERY_NAMES.forEach(m => add(m, '', false));
  }

  return [...byKey.values()].sort((a, b) => {
    if (a.weapons.length !== b.weapons.length) return b.weapons.length - a.weapons.length;
    if (a.fromSheet !== b.fromSheet) return a.fromSheet ? -1 : 1;
    return a.name.localeCompare(b.name, 'es');
  });
}

export function getMaxCastableSpellLevel(c) {
  const slots = getSpellSlotEntries(c);
  if (slots.length) return Math.max(...slots.map(s => s.level));
  const cls = getPrimaryClassId(c);
  const lvl = getLevel(c);
  if (['explorador', 'paladin'].includes(cls)) return Math.min(3, Math.ceil(lvl / 4));
  return Math.min(3, Math.ceil(lvl / 2));
}

export function getPreparedSpellLimit(c) {
  if (Number(c?.spells?.prepared) > 0) return Number(c.spells.prepared);
  const lvl = getLevel(c);
  const cls = getPrimaryClassId(c);
  if (['explorador', 'paladin'].includes(cls)) return Math.max(2, Math.min(15, lvl + 1));
  return Math.max(4, Math.min(22, lvl + 4));
}

export function getAlwaysPreparedSpellSet(c) {
  const set = new Set();
  const add = n => { if (n) set.add(normalizeText(n)); };
  (c?.spells?.freeInnateSpells || []).forEach(add);
  (c?.spells?.moonCircleSpells || []).forEach(add);
  if (c?.spells?.freeHuntersMark > 0) add('Marca del cazador');
  return set;
}

export function getAvailableSpellsForCharacter(c) {
  if (!c?.spells) return [];
  const alwaysSet = getAlwaysPreparedSpellSet(c);
  const byKey = new Map();
  const add = (rawName, fromSheet = false) => {
    const name = String(rawName || '').trim();
    if (!name) return;
    const key = normalizeText(name);
    const meta = getSpellMeta(name);
    const prev = byKey.get(key);
    if (prev) {
      if (fromSheet) prev.fromSheet = true;
      return;
    }
    byKey.set(key, {
      name,
      key,
      level: meta.level ?? 1,
      type: meta.type || 'action',
      range: meta.range || 0,
      concentration: Boolean(meta.concentration),
      ritual: Boolean(meta.ritual),
      isCantrip: (meta.level ?? 1) === 0,
      alwaysPrepared: alwaysSet.has(key),
      fromSheet,
      desc: meta.desc || ''
    });
  };

  (c.spells.availableNames || []).forEach(n => add(n, true));
  (c.spells.names || []).forEach(n => add(n, true));
  (c.spells.freeInnateSpells || []).forEach(n => add(n, true));
  (c.spells.moonCircleSpells || []).forEach(n => add(n, true));

  const clsId = getPrimaryClassId(c);
  const classCatalog = CLASS_SPELL_LISTS_2024[clsId];
  const maxLvl = getMaxCastableSpellLevel(c);
  if (classCatalog) {
    Object.entries(classCatalog).forEach(([lvlStr, list]) => {
      const lvl = Number(lvlStr);
      if (lvl <= maxLvl && Array.isArray(list)) list.forEach(n => add(n, false));
    });
  }

  return [...byKey.values()].sort((a, b) => {
    if (a.level !== b.level) return a.level - b.level;
    if (a.fromSheet !== b.fromSheet) return a.fromSheet ? -1 : 1;
    return a.name.localeCompare(b.name, 'es');
  });
}

export function applySessionLoadout(c, { masteries, spellNames } = {}) {
  if (!c) return;
  if (Array.isArray(masteries)) {
    const prevAvail = new Set((c.availableMasteries || []).map(normalizeText));
    const mergedAvail = [...(c.availableMasteries || [])];
    [...(c.masteries || []), ...masteries].forEach(m => {
      const k = normalizeText(m);
      if (k && !prevAvail.has(k)) { prevAvail.add(k); mergedAvail.push(m); }
    });
    c.availableMasteries = mergedAvail;
    c.masteries = [...new Set(masteries.map(m => String(m).trim()).filter(Boolean))];
  }
  if (Array.isArray(spellNames) && c.spells) {
    const prevAvail = new Set((c.spells.availableNames || []).map(normalizeText));
    const mergedAvail = [...(c.spells.availableNames || [])];
    [...(c.spells.names || []), ...spellNames].forEach(sp => {
      const k = normalizeText(sp);
      if (k && !prevAvail.has(k)) { prevAvail.add(k); mergedAvail.push(sp); }
    });
    c.spells.availableNames = mergedAvail;
    c.spells.names = [...new Set(spellNames.map(s => String(s).trim()).filter(Boolean))];
  }
}
