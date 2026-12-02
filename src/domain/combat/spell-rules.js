import { SPELL_META } from '../../data/rules/spells.js';
import { SPELL_META_EXTRA } from '../../data/rules/spells-extra.js';
import { getAbilityMod } from './combatant-stats.js';
import { hasMoonCircleForms } from './combatant-features.js';

export function getSpellMeta(name) {
  const key = String(name || '').toLowerCase();
  return SPELL_META[key] || SPELL_META_EXTRA[key] || {
    level: 1,
    type: 'action',
    range: 18,
    desc: `Conjuro de ficha (${name}).`
  };
}

export function spellActionType(name, c) {
  const customTime = c?.spells?.castingTimes?.[name];
  if (customTime && /minuto|hora|ritual/i.test(customTime)) return 'other';
  return getSpellMeta(name).type;
}

export function getSpellcastingMod(c) {
  const cls = String(c?.className || '').toLowerCase();
  if (/mago|art[ií]fice/.test(cls)) return getAbilityMod(c, 'Int');
  if (/bardo|hechicero|brujo|palad[ií]n/.test(cls)) return getAbilityMod(c, 'Car');
  return getAbilityMod(c, 'Sab');
}

export function getSpellSlotEntries(c) {
  const slots = [];
  Object.entries(c?.spells || {}).forEach(([key, value]) => {
    const match = key.match(/^level(\d+)Slots$/);
    if (match && Number(value) > 0) {
      slots.push({ level: Number(match[1]), max: Number(value), key: `spell-slot-${match[1]}` });
    }
  });
  return slots.sort((a, b) => a.level - b.level);
}

export function canSpendSpellSlotThisTurn(c, { isCantrip = false, isFreeCast = false } = {}) {
  if (isCantrip || isFreeCast) return { allowed: true, reason: '' };
  if (c?.turnSpellSlotSpent) {
    return {
      allowed: false,
      reason: 'Regla PHB 2024 (p. 236): ya gastaste 1 espacio de conjuro este turno. Solo puedes lanzar trucos o usos gratuitos.'
    };
  }
  return { allowed: true, reason: '' };
}

export function canCastInCurrentForm(c, spellName) {
  if (c?.raging) {
    return { allowed: false, reason: 'En Furia no puedes lanzar conjuros ni mantener Concentración (p. 51).' };
  }
  if (c?.wildShaped) {
    const moonSpells = (c?.spells?.moonCircleSpells || []).map(s => s.toLowerCase());
    const ok = hasMoonCircleForms(c) && moonSpells.includes(String(spellName || '').toLowerCase());
    if (!ok) {
      return { allowed: false, reason: 'En Forma Salvaje solo puedes lanzar conjuros del Círculo de la Luna (p. 97).' };
    }
  }
  return { allowed: true, reason: '' };
}

export function computeUpcastFormula(spellMeta, castLevel) {
  const baseLvl = Number(spellMeta?.level) || 0;
  const lvl = Math.max(baseLvl, Number(castLevel) || baseLvl);
  const extraLevels = Math.max(0, lvl - baseLvl);
  const base = spellMeta?.heal || spellMeta?.damage || '';
  if (!extraLevels || !spellMeta?.upcast || !base) return base;

  if (spellMeta.upcast.perLevelDarts) {
    const totalDarts = 3 + extraLevels * spellMeta.upcast.perLevelDarts;
    return `${totalDarts}d4+${totalDarts}`;
  }
  const addMatch = String(spellMeta.upcast.perLevelDice || '').match(/^(\d+)d(\d+)$/i);
  const baseMatch = String(base).match(/^(\d+)d(\d+)([+-]\d+)?$/i);
  if (addMatch && baseMatch && addMatch[2] === baseMatch[2]) {
    const count = Number(baseMatch[1]) + Number(addMatch[1]) * extraLevels;
    return `${count}d${baseMatch[2]}${baseMatch[3] || ''}`;
  }
  return addMatch ? `${base}+${Number(addMatch[1]) * extraLevels}d${addMatch[2]}` : base;
}

export function getSpellRangeSpec(spellName) {
  const meta = getSpellMeta(spellName);
  const range = Number(meta.range) || 0;
  return {
    range,
    area: meta.area || '',
    isSelf: range === 0,
    isTouch: range === 1.5,
    isMeleeSpell: Boolean(meta.meleeSpell) || range === 1.5,
    isRangedAttack: Boolean(meta.attack) && !meta.meleeSpell && range > 1.5
  };
}
