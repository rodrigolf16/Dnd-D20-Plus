import { pointToSegmentDist } from '../../domain/map/map-walls.js';
import { clampWallPoint, findNearestWallVertex, sampleCubicBezierWall } from '../../domain/map/wall-geometry.js';
import { emitToast, getState, saveState, uiState } from '../../application/store/encounter-store.js';
import { $ } from '../shared/dom.js';
import { clientToStageCoords } from './dm-map-viewport.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
let polyStart = null;
let polyAnchor = null;
let curveState = null;
let overlayGroup = null;

function ensureOverlayGroup() {
  const svg = $('#mapWallsSvg');
  if (!svg) return null;
  if (!overlayGroup || overlayGroup.parentNode !== svg) {
    overlayGroup = document.createElementNS(SVG_NS, 'g');
    overlayGroup.setAttribute('class', 'dm-wall-tool-overlay');
    svg.append(overlayGroup);
  }
  return overlayGroup;
}

function setHint(text) {
  const lbl = $('#mapActiveToolLabel');
  if (lbl && text) lbl.textContent = text;
}

function svgEl(tag, attrs) {
  const el = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
  return el;
}

function resolveSnappedPoint(clientX, clientY, extraPts = []) {
  const m = getState().map;
  const raw = clampWallPoint(clientToStageCoords(clientX, clientY), m);
  if ($('#mapWallSnapToggle')?.checked === false) return { pt: raw, snapped: false };
  const threshold = Math.max(12, 16 / (m.zoom || 1));
  const hit = findNearestWallVertex(raw.x, raw.y, m.walls || [], extraPts, threshold);
  return hit ? { pt: hit, snapped: true } : { pt: raw, snapped: false };
}

function renderWallToolPreview(cursorPt = null, snapped = false) {
  const g = ensureOverlayGroup();
  if (!g) return;
  g.replaceChildren();

  if (uiState.mapTool === 'wall' && polyAnchor && cursorPt) {
    g.append(svgEl('line', { x1: polyAnchor.x, y1: polyAnchor.y, x2: cursorPt.x, y2: cursorPt.y, class: 'dm-wall-preview' }));
  }

  if (uiState.mapTool === 'wall-curve' && curveState) {
    const { phase, p0, p3, c1, c2 } = curveState;
    if (phase === 'end' && cursorPt) {
      g.append(svgEl('line', { x1: p0.x, y1: p0.y, x2: cursorPt.x, y2: cursorPt.y, class: 'dm-wall-preview' }));
    } else if (phase === 'c1' || phase === 'c2') {
      const ctrl1 = c1 || p0;
      const ctrl2 = phase === 'c1' ? ctrl1 : (c2 || ctrl1);
      g.append(svgEl('path', { d: `M ${p0.x} ${p0.y} C ${ctrl1.x} ${ctrl1.y}, ${ctrl2.x} ${ctrl2.y}, ${p3.x} ${p3.y}`, class: 'dm-wall-preview' }));
      const hp = phase === 'c1' ? ctrl1 : ctrl2;
      g.append(svgEl('circle', { cx: hp.x, cy: hp.y, r: 5.5, class: 'dm-wall-curve-handle' }));
    }
  }

  if (snapped && cursorPt) {
    g.append(svgEl('circle', { cx: cursorPt.x, cy: cursorPt.y, r: 9, class: 'dm-wall-snap-ring' }));
  }
}

export function hasActiveWallDraft() { return !!(polyAnchor || curveState); }

export function resetWallDraft() {
  polyStart = null; polyAnchor = null; curveState = null;
  if (overlayGroup) overlayGroup.replaceChildren();
}

function commitCurveWall() {
  if (!curveState?.p0 || !curveState?.p3) { resetWallDraft(); return; }
  const { p0, p3, c1, c2 } = curveState;
  const ctrl1 = c1 || { x: (p0.x + p3.x) / 2, y: (p0.y + p3.y) / 2 };
  const segs = sampleCubicBezierWall(p0, ctrl1, c2 || ctrl1, p3, `curve-${Date.now()}`);
  resetWallDraft();
  if (segs.length) {
    getState().map.walls.push(...segs);
    saveState('map');
    emitToast(`〰 Pared curva trazada (${segs.length} tramos unidos)`);
  }
  setHint('〰 Pared curva (1/3): clicá inicio y fin');
}

export function confirmWallDraft() {
  if (uiState.mapTool === 'wall-curve' && (curveState?.phase === 'c1' || curveState?.phase === 'c2')) { commitCurveWall(); return true; }
  if (polyAnchor) { resetWallDraft(); emitToast('Trazo de pared cerrado'); return true; }
  return false;
}

export function undoLastWallSegmentOrCurve() {
  const m = getState().map;
  if (!m.walls?.length) { emitToast('No hay paredes para deshacer'); return; }
  const last = m.walls[m.walls.length - 1];
  if (last.groupId) {
    m.walls = m.walls.filter(w => w.groupId !== last.groupId);
    emitToast(last.groupId === 'auto-detect' ? 'Detección automática de paredes deshecha' : 'Último trazo de pared deshecho');
  } else {
    m.walls.pop();
    emitToast('Última pared eliminada');
  }
  saveState('map');
}

export function eraseWallAtPoint(clientX, clientY) {
  const m = getState().map;
  const pt = clientToStageCoords(clientX, clientY);
  const threshold = Math.max(12, 16 / (m.zoom || 1));
  let bestIdx = -1; let bestDist = Infinity;
  (m.walls || []).forEach((w, idx) => {
    const d = pointToSegmentDist(pt.x, pt.y, w.x1, w.y1, w.x2, w.y2);
    if (d < bestDist) { bestDist = d; bestIdx = idx; }
  });
  if (bestIdx < 0 || bestDist > threshold) return;
  const target = m.walls[bestIdx];
  if (target.groupId && target.groupId !== 'auto-detect') {
    m.walls = m.walls.filter(w => w.groupId !== target.groupId);
    emitToast('Trazo de pared eliminado');
  } else {
    m.walls.splice(bestIdx, 1);
    emitToast('Tramo de pared eliminado');
  }
  saveState('map');
}

export function handleWallPointerMove(e) {
  if (uiState.mapTool !== 'wall' && uiState.mapTool !== 'wall-curve') return;
  if (uiState.mapTool === 'wall-curve' && curveState && (curveState.phase === 'c1' || curveState.phase === 'c2')) {
    const pt = clampWallPoint(clientToStageCoords(e.clientX, e.clientY), getState().map);
    if (curveState.phase === 'c1') curveState.c1 = pt;
    else curveState.c2 = pt;
    renderWallToolPreview(pt, false);
    return;
  }
  const { pt, snapped } = resolveSnappedPoint(e.clientX, e.clientY, polyStart ? [polyStart] : []);
  renderWallToolPreview(pt, snapped);
}

export function handleWallPointerDown(e) {
  if (uiState.mapTool === 'wall') {
    const { pt } = resolveSnappedPoint(e.clientX, e.clientY, polyStart ? [polyStart] : []);
    if (!polyAnchor) {
      polyStart = pt; polyAnchor = pt;
      setHint('🧱 Pared recta: clic para continuar · clic der. para cortar');
      renderWallToolPreview(pt, true);
      return;
    }
    if (Math.hypot(pt.x - polyAnchor.x, pt.y - polyAnchor.y) < 6) return;
    getState().map.walls.push({ x1: polyAnchor.x, y1: polyAnchor.y, x2: pt.x, y2: pt.y });
    const closedLoop = polyStart && pt.x === polyStart.x && pt.y === polyStart.y;
    polyAnchor = closedLoop ? null : pt;
    if (closedLoop) polyStart = null;
    saveState('map');
    if (closedLoop) emitToast('🧱 Recinto cerrado sin huecos');
    renderWallToolPreview(pt, false);
    return;
  }

  if (uiState.mapTool === 'wall-curve') {
    if (!curveState) {
      const { pt } = resolveSnappedPoint(e.clientX, e.clientY);
      curveState = { phase: 'end', p0: pt, p3: null, c1: null, c2: null };
      setHint('〰 Curva (1/3): clicá el otro extremo de la pared');
      renderWallToolPreview(pt, true);
    } else if (curveState.phase === 'end') {
      const { pt } = resolveSnappedPoint(e.clientX, e.clientY, [curveState.p0]);
      if (Math.hypot(pt.x - curveState.p0.x, pt.y - curveState.p0.y) < 10) return;
      curveState.p3 = pt;
      curveState.c1 = { x: Math.round((curveState.p0.x + pt.x) / 2), y: Math.round((curveState.p0.y + pt.y) / 2) };
      curveState.phase = 'c1';
      setHint('〰 Curva (2/3): mové para doblar la 1.ª curva y clicá');
      renderWallToolPreview(curveState.c1, false);
    } else if (curveState.phase === 'c1') {
      const pt = clampWallPoint(clientToStageCoords(e.clientX, e.clientY), getState().map);
      curveState.c1 = pt; curveState.c2 = pt; curveState.phase = 'c2';
      setHint('〰 Curva (3/3): ajustá la 2.ª curva y clicá (o clic der. para fijar)');
      renderWallToolPreview(pt, false);
    } else {
      curveState.c2 = clampWallPoint(clientToStageCoords(e.clientX, e.clientY), getState().map);
      commitCurveWall();
    }
  }
}
