import { CAMPAIGN } from '../../data/campaign/index.js';
import { clone } from '../shared/formatters.js';
import { getAbilityMod, getLevel, getProficiencyBonus } from './combatant-stats.js';
import { hasFeature, hasFiresBurn, hasLargeForm } from './combatant-features.js';
import { getEffectiveSpeed } from './condition-rules.js';
import {
  enrichWeaponWithPhb2024,
  getAutoClassCounters,
  getMaxAttacksForCombatant,
  isWarlockPactCaster
} from './class-capabilities.js';
import { defaultMapState } from '../map/map-geometry.js';

export function ensureUseCounters(c) {
  if (!Array.isArray(c.limitedUses)) c.limitedUses = [];
  const add = (key, name, max, reset = 'long', extra = {}) => {
    if (!c.limitedUses.some(x => x.key === key)) {
      c.limitedUses.push({ key, name, max, remaining: max, reset, custom: false, ...extra });
    }
  };
  const level = getLevel(c);
  const pb = getProficiencyBonus(c);
  const slotReset = isWarlockPactCaster(c) ? 'short' : 'long';
  Object.entries(c.spells || {}).forEach(([key, value]) => {
    const m = key.match(/^level(\d+)Slots$/);
    if (m && Number(value) > 0) add(`spell-slot-${m[1]}`, `Espacios de conjuro · nivel ${m[1]}`, Number(value), slotReset);
  });
  if (c.spells?.freeHuntersMark > 0) add('free-hunters-mark', 'Marca del cazador · gratis', c.spells.freeHuntersMark, 'long');
  (c.spells?.freeInnateSpells || []).forEach(sp => {
    const slug = String(sp).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    add(`free-innate-${slug}`, `${sp} · uso gratis`, 1, 'long');
  });
  getAutoClassCounters(c).forEach(cnt => add(cnt.key, cnt.name, cnt.max, cnt.reset, cnt.shortRestore ? { shortRestore: cnt.shortRestore } : {}));
  if (hasFeature(c, /emboscador pavoroso/i)) add('dreadful-strike', 'Emboscador pavoroso', Math.max(1, getAbilityMod(c, 'Sab') || 3), 'long');
  if (hasFeature(c, /inspiración bárdica/i)) add('bardic-inspiration', 'Inspiración bárdica', Math.max(1, getAbilityMod(c, 'Car') || 1), level >= 5 ? 'either' : 'long');
  if (hasFeature(c, /cambio crónico/i)) add('chronal-shift', 'Cambio crónico', 2, 'long');
  if (hasFiresBurn(c)) add('fires-burn', 'Abrasión del fuego (+1d10)', pb, 'long');
  if (hasLargeForm(c)) add('large-form', 'Forma grande (2×2)', 1, 'long');
}

export function freshTurn(c, round = 1) {
  const maxAtk = getMaxAttacksForCombatant(c);
  c.turnState = { action: true, bonus: true, movement: true, reaction: true, freeObject: true };
  c.turnMovement = getEffectiveSpeed(c, round);
  c.turnMoved = false;
  c.turnMaxAttacks = maxAtk;
  c.turnAttacksRemaining = maxAtk;
  c.turnNickUsed = false;
  c.turnOffhandUsed = false;
  c.turnLightAttackMade = false;
  c.turnBaseAttackMade = false;
  c.turnCleaveUsed = false;
  c.turnLoadingUsed = false;
  c.turnSpellSlotSpent = false;
  c.attackSequenceOpen = false;
  c.turnDreadUsed = false;
  c.turnSneakUsed = false;
  c.turnFrenzyUsed = false;
  c.turnFiresBurnUsed = false;
  c.turnRecklessActive = false;
  c.recklessUntilTurn = false;
  c.steadyAimActive = false;
  c.slowedByTurn = false;
  c.sappedByTurn = false;
  c.conditions = (c.conditions || []).filter(cond =>
    !['Esquivando', 'Destrabado', 'Preparando acción', 'Escudo (+5 CA)', 'Ralentizado (-3 m)', 'Debilitado'].includes(cond)
  );
}

export function hydrateCombatant(c) {
  if (!c.type) c.type = 'pc';
  if (!c.size) c.size = 'Mediano';
  if (!Array.isArray(c.customActions)) c.customActions = [];
  if (!Array.isArray(c.conditions)) c.conditions = [];
  if (Array.isArray(c.weapons)) c.weapons = c.weapons.map(enrichWeaponWithPhb2024);
  if (c.spells && Array.isArray(c.spells.names) && !Array.isArray(c.spells.availableNames)) {
    c.spells.availableNames = [...c.spells.names];
  }
  if (!Array.isArray(c.availableMasteries)) {
    const fromW = (c.weapons || []).map(w => w?.mastery).filter(Boolean);
    c.availableMasteries = [...new Set([...(c.masteries || []), ...fromW])];
  }
  if (c.tempHp === undefined) c.tempHp = 0;
  if (!c.deathSaves) c.deathSaves = { successes: 0, failures: 0, stable: false };
  if (c.exhaustion === undefined) c.exhaustion = 0;
  if (c.heroicInspiration === undefined) c.heroicInspiration = false;
  if (c.wildShaped === undefined) c.wildShaped = false;
  if (c.largeFormActive === undefined) c.largeFormActive = false;
  if (c.vexTargetId === undefined) c.vexTargetId = null;
  if (c.stealthDc === undefined) c.stealthDc = null;
  if (c.actedThisCombat === undefined) c.actedThisCombat = false;
  if (c.markedTargetId === undefined) c.markedTargetId = null;
  if (c.concentration === undefined) c.concentration = null;
  if (c.raging === undefined) c.raging = false;
  if (c.defeated === undefined) c.defeated = c.type === 'enemy' && c.hp <= 0;
  if (!c.avatar && c.type !== 'enemy') {
    const orig = CAMPAIGN.characters.find(x => x.id === c.id);
    if (orig?.avatar) c.avatar = orig.avatar;
  }
  ensureUseCounters(c);
  if (!c.turnState) freshTurn(c, 1);
  if (c.turnState.freeObject === undefined) c.turnState.freeObject = true;
  return c;
}

export function nextNumberedEnemyName(baseName, combatants, usedNames = null) {
  const cleanBase = String(baseName || 'Adversario').trim().replace(/\s+\d+$/, '') || 'Adversario';
  const existing = usedNames || new Set((combatants || []).map(x => String(x.name || '').trim().toLowerCase()));
  let n = existing.has(cleanBase.toLowerCase()) ? 2 : 1;
  while (existing.has(`${cleanBase} ${n}`.toLowerCase())) n += 1;
  const result = `${cleanBase} ${n}`;
  existing.add(result.toLowerCase());
  return result;
}

export function buildClonedEnemy(src, combatants) {
  const cloneName = nextNumberedEnemyName(src.name, combatants);
  return hydrateCombatant({
    ...clone(src),
    id: `enemy-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: cloneName,
    hp: src.maxHp,
    tempHp: 0,
    defeated: false,
    conditions: [],
    concentration: null,
    markedTargetId: null
  });
}

export function buildDefaultState() {
  const combatants = clone(CAMPAIGN.characters).map(hydrateCombatant);
  const defaultId = combatants.some(c => c.id === 'khael') ? 'khael' : combatants[0]?.id || null;
  const defaultTarget = combatants.find(c => c.id !== defaultId)?.id || null;
  return {
    combatants,
    activeTurnId: defaultId,
    viewedId: defaultId,
    currentTargetId: defaultTarget,
    round: 1,
    initiativeRolled: false,
    paused: false,
    skipDefeated: true,
    enabledManuals: ['Manual del Jugador 2024'],
    nivel20: { url: CAMPAIGN.nivel20Url || 'https://nivel20.com' },
    map: defaultMapState(),
    logEntries: [
      {
        time: new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }),
        actor: 'DM',
        text: `Ronda 2.0 listo para ${CAMPAIGN.name}`,
        detail: 'Modo Juego 2D estilo BG3 · 12 clases PHB 2024 · Dados 3D sobre el tablero',
        symbol: '⚔'
      }
    ]
  };
}
