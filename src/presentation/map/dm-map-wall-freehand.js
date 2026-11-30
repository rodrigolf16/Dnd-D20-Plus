import {
  clampWallPoint,
  findNearestWallVertex,
  polylineToWallSegments,
  simplifyPolylineRdp
} from '../../domain/map/wall-geometry.js';
import { emitToast, getState, saveState } from '../../application/store/encounter-store.js';
import { $ } from '../shared/dom.js';
import { clientToStageCoords } from './dm-map-viewport.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function snapFreehandPt(clientX, clientY, m, extraPts = []) {
  const raw = clampWallPoint(clientToStageCoords(clientX, clientY), m);
  if ($('#mapWallSnapToggle')?.checked === false) return raw;
  const threshold = Math.max(12, 16 / (m.zoom || 1));
  return findNearestWallVertex(raw.x, raw.y, m.walls || [], extraPts, threshold) || raw;
}

export function startFreehandWallDrag(vp, e) {
  const m = getState().map;
  const startPt = snapFreehandPt(e.clientX, e.clientY, m);
  const pts = [startPt];
  const svg = $('#mapWallsSvg');
  const poly = document.createElementNS(SVG_NS, 'polyline');
  poly.setAttribute('class', 'dm-wall-preview');
  poly.setAttribute('points', `${startPt.x},${startPt.y}`);
  svg?.append(poly);

  const onMove = ev => {
    const p = clampWallPoint(clientToStageCoords(ev.clientX, ev.clientY), m);
    const last = pts[pts.length - 1];
    if (Math.hypot(p.x - last.x, p.y - last.y) < 5) return;
    pts.push(p);
    poly.setAttribute('points', pts.map(q => `${q.x},${q.y}`).join(' '));
  };

  const onEnd = ev => {
    try { vp.releasePointerCapture(ev.pointerId); } catch {}
    vp.removeEventListener('pointermove', onMove);
    vp.removeEventListener('pointerup', onEnd);
    vp.removeEventListener('pointercancel', onEnd);
    poly.remove();

    if (pts.length < 2) return;
    const endPt = snapFreehandPt(ev.clientX, ev.clientY, m, [startPt]);
    pts[pts.length - 1] = endPt;
    const closed = pts.length > 4 && Math.hypot(endPt.x - startPt.x, endPt.y - startPt.y) <= 14;
    if (closed) pts.pop();

    const simplified = simplifyPolylineRdp(pts, 7);
    const groupId = `free-${Date.now()}`;
    const segs = polylineToWallSegments(simplified, groupId, closed);
    if (!segs.length) return;
    m.walls.push(...segs);
    saveState('map');
    emitToast(`✏ Pared libre trazada (${segs.length} tramos unidos)`);
  };

  vp.addEventListener('pointermove', onMove);
  vp.addEventListener('pointerup', onEnd);
  vp.addEventListener('pointercancel', onEnd);
}
