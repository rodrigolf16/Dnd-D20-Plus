import { formatMeters } from '../../domain/shared/formatters.js';
import { getGridSizePx, metersToPx } from '../../domain/map/map-scale.js';
import { getWeaponRangeSpec } from '../../domain/combat/attack-rules.js';
import { getSpellRangeSpec } from '../../domain/combat/spell-rules.js';
import { getEffectiveSpeed } from '../../domain/combat/condition-rules.js';
import { computeGridDistanceMeters } from '../../domain/map/distance-tactics.js';
import { isBlockedByWalls } from '../../domain/map/map-walls.js';
import { isPointVisibleToPlayers } from '../../domain/map/vision-rules.js';
import { $ } from '../shared/dom.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const TONE_COLORS = {
  ally: { stroke: '#79df8d', text: '#ccf7d5' },
  enemy: { stroke: '#f07464', text: '#ffd4ce' },
  blocked: { stroke: '#f0a854', text: '#ffe2bc' },
  neutral: { stroke: '#e5c67a', text: '#f4f1df' }
};

function addSvg(svg, tag, attrs, txt = '') {
  const el = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
  if (txt) el.textContent = txt;
  svg.append(el);
  return el;
}

function isCombatantVisibleOnTv(c, state, sources) {
  if (!c) return false;
  const tok = state.map?.tokens?.[c.id];
  if (!tok || tok.hidden || tok.staged) return false;
  if (c.type !== 'enemy') return true;
  return isPointVisibleToPlayers(tok.x, tok.y, state, sources);
}

function drawTvDirectionalArrow(svg, { x1, y1, x2, y2, hasTarget, gridSize, tone, labelText }) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 10) return;

  const colors = TONE_COLORS[tone] || TONE_COLORS.neutral;
  const ux = dx / len;
  const uy = dy / len;
  const tipOffset = hasTarget ? Math.min(len * 0.44, Math.max(20, (gridSize || 56) * 0.46)) : 4;
  const headLen = 18;
  const headHalfW = 9;
  const tx = len > tipOffset + 8 ? x2 - ux * tipOffset : x2;
  const ty = len > tipOffset + 8 ? y2 - uy * tipOffset : y2;
  const bx = tx - ux * headLen;
  const by = ty - uy * headLen;
  const px = -uy * headHalfW;
  const py = ux * headHalfW;

  addSvg(svg, 'circle', { cx: x1, cy: y1, r: 6, fill: colors.stroke, class: 'tv-arrow-origin' });
  addSvg(svg, 'line', {
    x1, y1,
    x2: len > headLen + tipOffset ? bx : tx,
    y2: len > headLen + tipOffset ? by : ty,
    stroke: colors.stroke,
    'stroke-width': 4.5,
    'stroke-linecap': 'round',
    'stroke-dasharray': tone === 'blocked' ? '6 7' : '12 7',
    class: 'tv-arrow-line'
  });
  addSvg(svg, 'polygon', {
    points: `${tx},${ty} ${bx + px},${by + py} ${bx - px},${by - py}`,
    fill: colors.stroke,
    class: 'tv-arrow-head'
  });

  if (labelText) {
    const mx = (x1 + tx) / 2;
    const my = (y1 + ty) / 2 - 14;
    const w = Math.max(66, labelText.length * 8.2 + 22);
    addSvg(svg, 'rect', {
      x: mx - w / 2, y: my - 14, width: w, height: 24, rx: 12,
      fill: 'rgba(13, 17, 12, 0.94)', stroke: colors.stroke, 'stroke-width': 1.6,
      class: 'tv-arrow-pill'
    });
    addSvg(svg, 'text', {
      x: mx, y: my + 2, 'text-anchor': 'middle', fill: colors.text,
      class: 'tv-arrow-label'
    }, labelText);
  }
}

export function renderPlayerActiveOverlay(state, act, m, sources) {
  const svg = $('#playerRangeSvg');
  if (!svg) return;
  svg.replaceChildren();
  const gs = getGridSizePx(m);

  if (act && act.type !== 'enemy') {
    const tok = m.tokens?.[act.id];
    if (tok && !tok.hidden && !tok.staged) {
      addSvg(svg, 'circle', { cx: tok.x, cy: tok.y, r: Math.max(22, gs * (act.largeFormActive ? 2 : (Number(tok.size) || 1)) * 0.56), class: 'active-turn-aura' });
      const remMove = act.turnMovement ?? getEffectiveSpeed(act, state.round || 1);
      if (remMove > 0) {
        const r = metersToPx(remMove, m);
        addSvg(svg, 'circle', { cx: tok.x, cy: tok.y, r, class: 'move-range-ring' });
        addSvg(svg, 'text', { x: tok.x, y: tok.y - r + 14, 'text-anchor': 'middle', class: 'move-range-label' }, `⌁ ${formatMeters(remMove)} m mov.`);
      }
    }
  }

  const prev = state.livePreview;
  if (!prev?.actorId) return;
  const actor = state.combatants.find(x => x.id === prev.actorId);
  if (!isCombatantVisibleOnTv(actor, state, sources)) return;
  const aTok = m.tokens[actor.id];

  if (actor.type !== 'enemy') {
    let primaryM = 0; let longM = 0;
    if (prev.weaponName) {
      const w = (actor.weapons || []).find(x => x.name.toLowerCase() === prev.weaponName.toLowerCase());
      if (w) { const s = getWeaponRangeSpec(w); primaryM = s.isMelee && !s.isRanged ? s.reach : (s.normalRange || s.reach); longM = s.longRange || 0; }
    } else if (prev.spellName) {
      primaryM = getSpellRangeSpec(prev.spellName).range || 0;
    }
    if (primaryM > 0) addSvg(svg, 'circle', { cx: aTok.x, cy: aTok.y, r: metersToPx(primaryM, m), class: 'range-ring-normal' });
    if (longM > primaryM) addSvg(svg, 'circle', { cx: aTok.x, cy: aTok.y, r: metersToPx(longM, m), class: 'range-ring-long' });
  }

  const tgt = prev.targetId ? state.combatants.find(x => x.id === prev.targetId) : null;
  const tgtVisible = isCombatantVisibleOnTv(tgt, state, sources);
  const tTok = tgtVisible ? m.tokens[tgt.id] : null;
  const hasFreePoint = !tgtVisible && Number.isFinite(prev.toX) && Number.isFinite(prev.toY);
  if (!tTok && !hasFreePoint) return;

  const x2 = tTok ? tTok.x : prev.toX;
  const y2 = tTok ? tTok.y : prev.toY;
  const blocked = isBlockedByWalls(aTok.x, aTok.y, x2, y2, m.walls || []);
  const tone = blocked ? 'blocked' : prev.tone || (tgt ? (tgt.type === actor.type ? 'ally' : 'enemy') : 'neutral');
  const dM = tTok ? computeGridDistanceMeters(aTok, actor, tTok, tgt, m) : null;
  const distTag = dM != null ? `${formatMeters(dM)} m` : '';
  const labelText = [distTag, blocked ? '🧱' : ''].filter(Boolean).join(' ');

  drawTvDirectionalArrow(svg, { x1: aTok.x, y1: aTok.y, x2, y2, hasTarget: Boolean(tTok), gridSize: gs, tone, labelText });
}
