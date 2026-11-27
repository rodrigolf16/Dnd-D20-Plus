import { getGridSizePx } from './map-scale.js';
import { isBlockedByWalls } from './map-walls.js';
import { getWeaponRangeSpec } from '../combat/attack-rules.js';
import { getSpellRangeSpec } from '../combat/spell-rules.js';
import {
  hasAssassinate,
  hasCrossbowExpert,
  hasSharpshooter,
  hasSneakAttack,
  hasSpellSniper,
  isCrossbowWeapon,
  isSneakEligibleWeapon
} from '../combat/combatant-features.js';
import { getConditionMeta, hasCondition, isIncapacitated } from '../combat/condition-rules.js';

export function getTokenSizeSquares(combatant, token = null) {
  if (combatant?.largeFormActive) return 2;
  const raw = String(token?.size || combatant?.size || 'Mediano').toLowerCase();
  if (/gargant/.test(raw)) return 4;
  if (/enorme/.test(raw)) return 3;
  if (/grande/.test(raw)) return 2;
  return 1;
}

export function computeGridDistanceMeters(tokA, combA, tokB, combB, map) {
  if (!tokA || !tokB || tokA.staged || tokB.staged) return null;
  const gs = getGridSizePx(map);
  const mps = Number(map?.metersPerSquare) || 1.5;
  const sizeA = getTokenSizeSquares(combA, tokA);
  const sizeB = getTokenSizeSquares(combB, tokB);
  const ax = tokA.x / gs;
  const ay = tokA.y / gs;
  const bx = tokB.x / gs;
  const by = tokB.y / gs;
  const gapX = Math.max(0, Math.abs(ax - bx) - (sizeA + sizeB) / 2);
  const gapY = Math.max(0, Math.abs(ay - by) - (sizeA + sizeB) / 2);
  const squares = Math.max(gapX, gapY) + 1;
  if (Math.abs(ax - bx) < 0.05 && Math.abs(ay - by) < 0.05) return 0;
  return Math.round(squares * mps * 10) / 10;
}

export function hasAdjacentHostile(actor, state) {
  const map = state?.map;
  const actorTok = map?.tokens?.[actor?.id];
  if (!map || !actorTok || actorTok.staged) return false;
  return (state.combatants || []).some(other => {
    if (!other || other.id === actor.id || other.defeated || other.hp <= 0) return false;
    if (other.type === actor.type) return false;
    if (isIncapacitated(other)) return false;
    const tok = map.tokens[other.id];
    if (!tok || tok.staged || tok.hidden) return false;
    const dist = computeGridDistanceMeters(actorTok, actor, tok, other, map);
    return dist !== null && dist <= 1.5;
  });
}

export function hasAllyNearTarget(attacker, target, state) {
  const map = state?.map;
  const targetTok = map?.tokens?.[target?.id];
  if (!map || !targetTok || targetTok.staged) return false;
  return (state.combatants || []).some(ally => {
    if (!ally || ally.id === attacker.id || ally.id === target.id) return false;
    if (ally.type !== attacker.type || ally.defeated || ally.hp <= 0) return false;
    if (isIncapacitated(ally)) return false;
    const tok = map.tokens[ally.id];
    if (!tok || tok.staged) return false;
    const dist = computeGridDistanceMeters(tok, ally, targetTok, target, map);
    return dist !== null && dist <= 1.5;
  });
}

export function getCoverAcBonus(cover) {
  if (cover === 'half') return 2;
  if (cover === 'three_quarters') return 5;
  return 0;
}

function collectConditionModifiers(attacker, target, distanceM, round) {
  const adv = [];
  const disadv = [];
  (attacker?.conditions || []).forEach(c => {
    const meta = getConditionMeta(c);
    if (meta?.attacksByDisadv) disadv.push(`Atacante ${meta.id}`);
    if (meta?.invisible) adv.push('Atacante Invisible');
  });
  (target?.conditions || []).forEach(c => {
    const meta = getConditionMeta(c);
    if (meta?.attacksAgainstAdv) adv.push(`Objetivo ${meta.id}`);
    if (meta?.invisible) disadv.push('Objetivo Invisible');
    if (meta?.prone && distanceM !== null) {
      if (distanceM <= 1.5) adv.push('Objetivo Derribado (≤1,5 m)');
      else disadv.push('Objetivo Derribado (>1,5 m)');
    }
  });
  if (hasCondition(target, 'Esquivando')) disadv.push('Objetivo Esquivando');
  if (attacker?.turnRecklessActive || attacker?.recklessUntilTurn) adv.push('Ataque temerario');
  if (attacker?.steadyAimActive) adv.push('Puntería certera');
  if (attacker?.vexTargetId && attacker.vexTargetId === target?.id) adv.push('Molestar activo');
  if (attacker?.sappedByTurn) disadv.push('Debilitado');
  if (round === 1 && hasAssassinate(attacker) && target && !target.actedThisCombat) {
    adv.push('Asesinar (Ronda 1)');
  }
  return { adv, disadv };
}

export function evaluateWeaponAttackTactics({ attacker, weapon, target, state, cover = 'none', mode = 'auto' }) {
  const map = state?.map;
  const atkTok = map?.tokens?.[attacker?.id];
  const tgtTok = map?.tokens?.[target?.id];
  const spec = getWeaponRangeSpec(weapon);
  const distanceM = computeGridDistanceMeters(atkTok, attacker, tgtTok, target, map);
  const lineBlocked = (atkTok && tgtTok && !atkTok.staged && !tgtTok.staged)
    ? isBlockedByWalls(atkTok.x, atkTok.y, tgtTok.x, tgtTok.y, map?.walls || [])
    : false;

  const { adv, disadv } = collectConditionModifiers(attacker, target, distanceM, state?.round || 1);
  let rangeStatus = 'unplaced';
  let inRange = true;
  let usingRanged = !spec.isMelee || mode === 'thrown';

  if (distanceM !== null) {
    if (spec.isMelee && mode !== 'thrown' && distanceM <= spec.reach) {
      rangeStatus = 'melee';
      usingRanged = false;
    } else if (spec.isRanged && distanceM <= spec.normalRange) {
      rangeStatus = 'normal';
      usingRanged = true;
    } else if (spec.isRanged && distanceM <= spec.longRange) {
      rangeStatus = 'long';
      usingRanged = true;
      if (!hasSharpshooter(attacker)) disadv.push(`Rango largo (${distanceM} m > ${spec.normalRange} m)`);
    } else {
      rangeStatus = 'out_of_range';
      inRange = false;
    }
  }

  if (usingRanged && hasAdjacentHostile(attacker, state)) {
    const exempt = hasCrossbowExpert(attacker) && isCrossbowWeapon(weapon);
    if (!exempt) disadv.push('Enemigo adyacente (≤1,5 m) al disparar');
  }

  const netRollMode = (adv.length > 0 && disadv.length > 0)
    ? 'normal'
    : adv.length > 0 ? 'advantage' : disadv.length > 0 ? 'disadvantage' : 'normal';

  const allyAdjacent = target ? hasAllyNearTarget(attacker, target, state) : false;
  const sneakEligible = hasSneakAttack(attacker) &&
    !attacker.turnSneakUsed &&
    isSneakEligibleWeapon(weapon) &&
    netRollMode !== 'disadvantage' &&
    (netRollMode === 'advantage' || allyAdjacent);

  return {
    distanceM,
    spec,
    rangeStatus,
    inRange,
    usingRanged,
    lineBlocked,
    coverAcBonus: getCoverAcBonus(cover),
    advReasons: adv,
    disadvReasons: disadv,
    netRollMode,
    allyAdjacent,
    sneakEligible,
    autoCrit: Boolean(distanceM !== null && distanceM <= 1.5 && (target?.conditions || []).some(c => getConditionMeta(c)?.autoCritMelee))
  };
}

export function evaluateSpellTactics({ caster, spellName, target, state }) {
  const map = state?.map;
  const atkTok = map?.tokens?.[caster?.id];
  const tgtTok = map?.tokens?.[target?.id];
  const spec = getSpellRangeSpec(spellName);
  const distanceM = computeGridDistanceMeters(atkTok, caster, tgtTok, target, map);
  const lineBlocked = (atkTok && tgtTok && !atkTok.staged && !tgtTok.staged)
    ? isBlockedByWalls(atkTok.x, atkTok.y, tgtTok.x, tgtTok.y, map?.walls || [])
    : false;
  const inRange = spec.isSelf || distanceM === null || distanceM <= spec.range;
  const { adv, disadv } = collectConditionModifiers(caster, target, distanceM, state?.round || 1);
  if (spec.isRangedAttack && hasAdjacentHostile(caster, state) && !hasSpellSniper(caster)) {
    disadv.push('Enemigo a ≤1,5 m al atacar con conjuro a distancia');
  }
  const netRollMode = (adv.length > 0 && disadv.length > 0)
    ? 'normal'
    : adv.length > 0 ? 'advantage' : disadv.length > 0 ? 'disadvantage' : 'normal';
  return { distanceM, spec, inRange, lineBlocked, advReasons: adv, disadvReasons: disadv, netRollMode };
}
