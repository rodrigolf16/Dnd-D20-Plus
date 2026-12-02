import { collectRealLightSources, isUmbralInvisible } from '../map/enemy-vision-rules.js';
import { computeGridDistanceMeters } from '../map/distance-tactics.js';
import { isBlockedByWalls } from '../map/map-walls.js';
import { getEffectiveAc, getEffectiveSpeed } from '../combat/condition-rules.js';

export const PEER_PREFIX = 'ronda-d20plus-dm-';
export const DEFAULT_PLAYER_BASE_URL = 'https://rodrigolf16.github.io/Dnd-D20-Plus/player.html';

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i += 1) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

export function normalizeRoomCode(raw) {
  return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
}

export function peerIdForCode(code) {
  return `${PEER_PREFIX}${normalizeRoomCode(code).toLowerCase()}`;
}

export function buildJoinUrl(code, baseUrl = DEFAULT_PLAYER_BASE_URL) {
  const base = String(baseUrl || DEFAULT_PLAYER_BASE_URL).trim() || DEFAULT_PLAYER_BASE_URL;
  const clean = normalizeRoomCode(code);
  try {
    const u = new URL(base);
    if (clean) u.searchParams.set('room', clean);
    return u.toString();
  } catch {
    const sep = base.includes('?') ? '&' : '?';
    return clean ? `${base}${sep}room=${encodeURIComponent(clean)}` : base;
  }
}

function buildSafeTargetsForPc(pc, state, isHiddenEnemy) {
  const map = state.map;
  const pcTok = map?.tokens?.[pc.id];
  return (state.combatants || [])
    .filter(e => e.type === 'enemy' && !isHiddenEnemy(e) && !e.defeated && e.hp > 0)
    .map(e => {
      const eTok = map?.tokens?.[e.id];
      const distanceM = computeGridDistanceMeters(pcTok, pc, eTok, e, map);
      const lineBlocked = (pcTok && eTok && !pcTok.staged && !eTok.staged)
        ? isBlockedByWalls(pcTok.x, pcTok.y, eTok.x, eTok.y, map?.walls || [])
        : false;
      return {
        id: e.id,
        name: e.name,
        distanceM,
        lineBlocked,
        conditions: Array.isArray(e.conditions) ? [...e.conditions] : []
      };
    })
    .sort((a, b) => (a.distanceM ?? 999) - (b.distanceM ?? 999));
}

export function buildPlayerPayload(state, campaignName = 'Las Grietas de Aethelgard') {
  if (!state || !Array.isArray(state.combatants)) return null;

  const mapTokens = state.map?.tokens || {};
  const lightSources = state.map ? collectRealLightSources(state) : [];
  const byId = id => state.combatants.find(c => c.id === id) || null;
  const isHiddenEnemy = c => c.type === 'enemy' && (!!mapTokens[c.id]?.hidden || !!mapTokens[c.id]?.staged);

  const active = byId(state.activeTurnId);
  const activeTurnName = !active ? '' : isHiddenEnemy(active) ? 'Adversario' : active.name;

  const initiativeOrder = state.combatants
    .filter(c => !isHiddenEnemy(c))
    .map(c => ({
      id: c.id,
      name: c.name,
      type: c.type === 'enemy' ? 'enemy' : 'pc',
      initRoll: c.initiativeRoll ?? c.initRoll ?? null,
      active: c.id === state.activeTurnId,
      defeated: !!(c.defeated || c.hp <= 0)
    }));

  const characters = state.combatants
    .filter(c => c.type !== 'enemy')
    .map(c => {
      const marked = c.markedTargetId ? byId(c.markedTargetId) : null;
      const safeAvatar = (typeof c.avatar === 'string' && (!c.avatar.startsWith('data:') || c.avatar.length < 12000)) ? c.avatar : '';
      const baseConds = Array.isArray(c.conditions) ? [...c.conditions] : [];
      if (state.map && isUmbralInvisible(c, mapTokens[c.id], state, lightSources)) {
        if (!baseConds.some(x => /invisible/i.test(x))) baseConds.unshift('👻 Invisible (oscuridad total)');
      }
      return {
        id: c.id,
        name: c.name,
        avatar: safeAvatar,
        owner: c.owner || '',
        species: c.species || '',
        size: c.largeFormActive ? 'Grande' : (c.size || 'Mediano'),
        level: c.level || 1,
        className: c.className || '',
        hp: c.hp ?? 0,
        tempHp: c.tempHp ?? 0,
        maxHp: c.maxHp ?? 1,
        ac: getEffectiveAc(c),
        initiative: c.initiative ?? 0,
        initRoll: c.initiativeRoll ?? c.initRoll ?? null,
        speed: getEffectiveSpeed(c, state.round || 1),
        turnMovement: c.turnMovement ?? getEffectiveSpeed(c, state.round || 1),
        perception: c.perception ?? null,
        stats: c.stats || {},
        saves: c.saves || {},
        skills: c.skills || {},
        masteries: Array.isArray(c.masteries) ? c.masteries : [],
        availableMasteries: Array.isArray(c.availableMasteries) ? c.availableMasteries : [],
        feats: Array.isArray(c.feats) ? c.feats : [],
        features: Array.isArray(c.features) ? c.features : [],
        spells: c.spells || null,
        weapons: Array.isArray(c.weapons) ? c.weapons : [],
        equipment: Array.isArray(c.equipment) ? c.equipment : [],
        coins: c.coins || null,
        inventoryItems: Array.isArray(c.inventoryItems) ? c.inventoryItems : null,
        companion: c.companion || '',
        languages: Array.isArray(c.languages) ? c.languages : [],
        proficiencies: Array.isArray(c.proficiencies) ? c.proficiencies : [],
        background: c.background || '',
        details: Array.isArray(c.details) ? c.details : [],
        limitedUses: Array.isArray(c.limitedUses) ? c.limitedUses : [],
        customActions: Array.isArray(c.customActions) ? c.customActions : [],
        turnState: c.turnState || { action: true, bonus: true, reaction: true, freeObject: true },
        turnMaxAttacks: c.turnMaxAttacks ?? 1,
        turnAttacksRemaining: c.turnAttacksRemaining ?? 1,
        attackSequenceOpen: !!c.attackSequenceOpen,
        turnBaseAttackMade: !!c.turnBaseAttackMade,
        turnLightAttackMade: !!c.turnLightAttackMade,
        turnNickUsed: !!c.turnNickUsed,
        turnOffhandUsed: !!c.turnOffhandUsed,
        turnSpellSlotSpent: !!c.turnSpellSlotSpent,
        turnRecklessActive: !!c.turnRecklessActive,
        turnFrenzyUsed: !!c.turnFrenzyUsed,
        turnDreadUsed: !!c.turnDreadUsed,
        turnSneakUsed: !!c.turnSneakUsed,
        turnMoved: !!c.turnMoved,
        raging: !!c.raging,
        wildShaped: !!c.wildShaped,
        largeFormActive: !!c.largeFormActive,
        steadyAimActive: !!c.steadyAimActive,
        heroicInspiration: !!c.heroicInspiration,
        exhaustion: c.exhaustion ?? 0,
        deathSaves: c.deathSaves || { successes: 0, failures: 0, stable: false },
        vexTargetId: c.vexTargetId || null,
        stealthDc: c.stealthDc ?? null,
        markedTargetName: marked && !isHiddenEnemy(marked) ? marked.name : (marked ? 'Objetivo marcado' : ''),
        concentration: c.concentration || null,
        conditions: baseConds,
        visibleTargets: buildSafeTargetsForPc(c, state, isHiddenEnemy),
        defeated: !!(c.defeated || c.hp <= 0)
      };
    });

  const rawSave = state.activeSavePrompt || null;
  const saveTarget = rawSave?.targetId ? byId(rawSave.targetId) : null;
  const activeSavePrompt = rawSave && saveTarget && !isHiddenEnemy(saveTarget)
    ? {
        id: rawSave.id,
        targetId: rawSave.targetId,
        targetName: rawSave.targetName,
        targetType: rawSave.targetType,
        ability: rawSave.ability,
        abilityShort: rawSave.abilityShort,
        abilityLabel: rawSave.abilityLabel,
        dc: rawSave.dc,
        saveBonus: rawSave.saveBonus,
        sourceName: rawSave.sourceName || ''
      }
    : null;

  return {
    version: 2,
    campaignName,
    round: state.round || 1,
    paused: !!state.paused,
    combatAssistMode: Boolean(state.map?.combatAssistMode),
    activeSavePrompt,
    activeTurnId: state.activeTurnId || '',
    activeTurnType: active?.type === 'enemy' ? 'enemy' : 'pc',
    activeTurnName,
    initiativeOrder,
    characters,
    sentAt: Date.now()
  };
}
