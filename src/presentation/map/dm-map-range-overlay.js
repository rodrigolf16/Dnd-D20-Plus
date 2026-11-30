import { formatMeters } from '../../domain/shared/formatters.js';
import { getGridSizePx, metersToPx } from '../../domain/map/map-scale.js';
import { getWeaponRangeSpec } from '../../domain/combat/attack-rules.js';
import { getSpellRangeSpec } from '../../domain/combat/spell-rules.js';
import { getEffectiveSpeed } from '../../domain/combat/condition-rules.js';
import { evaluateSpellTactics, evaluateWeaponAttackTactics } from '../../domain/map/distance-tactics.js';
import { activeTurnCombatant, byId, getState, uiState, viewed } from '../../application/store/encounter-store.js';
import { $ } from '../shared/dom.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
  return el;
}

export function isMapTargetingActive() {
  const mc = uiState.mapCombat;
  return mc.weaponIdx !== null || Boolean(mc.spellName) || Boolean(mc.unarmedMode);
}

function renderInspectedMoveOverlay(svg, state, m, gs) {
  if (!state.viewedId || state.viewedId === state.activeTurnId) return;
  const sel = viewed();
  const selTok = sel ? m.tokens?.[sel.id] : null;
  if (!sel || !selTok || selTok.staged || sel.defeated || sel.hp <= 0) return;

  const sizeSq = sel.largeFormActive ? 2 : (Number(selTok.size) || 1);
  const auraR = Math.max(22, (gs * sizeSq) * 0.56);
  svg.append(svgEl('circle', { cx: selTok.x, cy: selTok.y, r: auraR, class: 'inspected-turn-aura' }));

  const speedM = getEffectiveSpeed(sel, state.round);
  if (speedM > 0) {
    const moveR = metersToPx(speedM, m);
    svg.append(svgEl('circle', { cx: selTok.x, cy: selTok.y, r: moveR, class: 'inspected-move-ring' }));
    const lbl = svgEl('text', { x: selTok.x, y: selTok.y - moveR + 14, class: 'inspected-move-label', 'text-anchor': 'middle' });
    lbl.textContent = `⌁ ${sel.name}: ${formatMeters(speedM)} m`;
    svg.append(lbl);
  }
}

export function renderDmRangeOverlaySvg() {
  const svg = $('#mapRangeSvg');
  if (!svg) return;
  svg.replaceChildren();

  const state = getState();
  const m = state.map;
  const gs = getGridSizePx(m);
  renderInspectedMoveOverlay(svg, state, m, gs);

  const actor = activeTurnCombatant();
  const atkTok = actor ? m.tokens?.[actor.id] : null;
  if (!actor || !atkTok || atkTok.staged) return;

  // 1. Always show Active Turn Aura & Remaining Movement Distance Ring
  const sizeSq = actor.largeFormActive ? 2 : (Number(atkTok.size) || 1);
  const auraR = Math.max(22, (gs * sizeSq) * 0.56);
  svg.append(svgEl('circle', { cx: atkTok.x, cy: atkTok.y, r: auraR, class: 'active-turn-aura' }));

  const remMove = actor.turnMovement ?? getEffectiveSpeed(actor, state.round);
  if (remMove > 0) {
    const moveR = metersToPx(remMove, m);
    svg.append(svgEl('circle', { cx: atkTok.x, cy: atkTok.y, r: moveR, class: 'move-range-ring' }));
    const mLbl = svgEl('text', { x: atkTok.x, y: atkTok.y - moveR + 14, class: 'move-range-label', 'text-anchor': 'middle' });
    mLbl.textContent = `⌁ ${formatMeters(remMove)} m mov.`;
    svg.append(mLbl);
  }

  if (!isMapTargetingActive()) return;

  const mc = uiState.mapCombat;
  let primaryM = 0;
  let longM = 0;
  let tactics = null;
  const target = mc.targetId ? byId(mc.targetId) : null;

  if (mc.weaponIdx !== null) {
    const weapon = (actor.weapons || [])[mc.weaponIdx];
    if (!weapon) return;
    const spec = getWeaponRangeSpec(weapon);
    primaryM = spec.isMelee && !spec.isRanged ? spec.reach : (spec.normalRange || spec.reach);
    longM = spec.longRange || 0;
    if (spec.isMelee && spec.isThrown && spec.reach > 0) {
      svg.append(svgEl('circle', { cx: atkTok.x, cy: atkTok.y, r: metersToPx(spec.reach, m), class: 'range-ring-melee' }));
    }
    if (target) tactics = evaluateWeaponAttackTactics({ attacker: actor, weapon, target, state, cover: mc.cover });
  } else if (mc.spellName) {
    const spec = getSpellRangeSpec(mc.spellName);
    primaryM = spec.range || 0;
    if (target) tactics = evaluateSpellTactics({ caster: actor, spellName: mc.spellName, target, state });
  } else if (mc.unarmedMode) {
    primaryM = 1.5;
    if (target) {
      tactics = evaluateWeaponAttackTactics({
        attacker: actor, weapon: { name: 'Sin armas', reach: 1.5, tags: ['cuerpo a cuerpo'] }, target, state
      });
    }
  }

  if (primaryM > 0) svg.append(svgEl('circle', { cx: atkTok.x, cy: atkTok.y, r: metersToPx(primaryM, m), class: 'range-ring-normal' }));
  if (longM > primaryM) svg.append(svgEl('circle', { cx: atkTok.x, cy: atkTok.y, r: metersToPx(longM, m), class: 'range-ring-long' }));

  const tgtTok = target ? m.tokens?.[target.id] : null;
  if (target && tgtTok && !tgtTok.staged) {
    const statusCls = tactics?.lineBlocked || tactics?.inRange === false
      ? 'target-line-bad'
      : tactics?.rangeStatus === 'long' ? 'target-line-warn' : 'target-line-ok';
    svg.append(svgEl('line', { x1: atkTok.x, y1: atkTok.y, x2: tgtTok.x, y2: tgtTok.y, class: statusCls }));
    const midX = (atkTok.x + tgtTok.x) / 2;
    const midY = (atkTok.y + tgtTok.y) / 2;
    const distLabel = tactics?.distanceM != null ? `${formatMeters(tactics.distanceM)} m` : '—';
    const text = svgEl('text', { x: midX, y: midY - 8, class: `target-dist-label ${statusCls}`, 'text-anchor': 'middle' });
    text.textContent = tactics?.lineBlocked ? `🧱 ${distLabel}` : distLabel;
    svg.append(text);
  }
}
