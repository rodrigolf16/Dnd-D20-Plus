import { formatMeters } from '../../domain/shared/formatters.js';
import { getState } from '../../application/store/encounter-store.js';
import { $ } from '../shared/dom.js';
import { renderDmFogLayer } from './dm-dungeon-fog.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

export function renderDmManualFogCanvas(m, visionSources = null) {
  const st = getState();
  renderDmFogLayer(st?.map === m ? st : { ...st, map: m }, visionSources);
}

export function renderDmWallsSvg(m) {
  const svg = $('#mapWallsSvg');
  if (!svg) return;
  svg.replaceChildren();
  const walls = Array.isArray(m.walls) ? m.walls : [];
  const countEl = $('#mapWallCount');
  if (countEl) countEl.textContent = String(walls.length);

  walls.forEach((w, idx) => {
    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('x1', String(w.x1));
    line.setAttribute('y1', String(w.y1));
    line.setAttribute('x2', String(w.x2));
    line.setAttribute('y2', String(w.y2));
    line.setAttribute('class', 'dm-wall-seg');
    line.dataset.wallIdx = String(idx);
    svg.append(line);

    const c1 = document.createElementNS(SVG_NS, 'circle');
    c1.setAttribute('cx', String(w.x1)); c1.setAttribute('cy', String(w.y1)); c1.setAttribute('r', '4');
    c1.setAttribute('class', 'dm-wall-node');
    const c2 = document.createElementNS(SVG_NS, 'circle');
    c2.setAttribute('cx', String(w.x2)); c2.setAttribute('cy', String(w.y2)); c2.setAttribute('r', '4');
    c2.setAttribute('class', 'dm-wall-node');
    svg.append(c1, c2);
  });
}

function appendVisionShape(svg, s, cls) {
  if (!s || s.dimPx <= 0) return;
  if (s.polygon && s.polygon.length >= 3) {
    const poly = document.createElementNS(SVG_NS, 'polygon');
    poly.setAttribute('points', s.polygon.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));
    poly.setAttribute('class', cls);
    svg.append(poly);
  } else {
    const circle = document.createElementNS(SVG_NS, 'circle');
    circle.setAttribute('cx', String(s.x));
    circle.setAttribute('cy', String(s.y));
    circle.setAttribute('r', String(s.dimPx));
    circle.setAttribute('class', cls);
    svg.append(circle);
  }
}

function renderInspectedVision(svg, state, visionSources, enemySources) {
  if (!state || !state.viewedId || state.viewedId === state.activeTurnId) return;
  const src = visionSources.find(s => s.combatantId === state.viewedId)
    || enemySources.find(es => es.enemyId === state.viewedId);
  if (!src || src.dimPx <= 0) return;

  appendVisionShape(svg, src, 'vision-ring-inspected');
  const meters = src.visionMeters ?? src.darkvisionMeters;
  if (meters > 0 && src.dimPx < 1400) {
    const lbl = document.createElementNS(SVG_NS, 'text');
    lbl.setAttribute('x', String(src.x));
    lbl.setAttribute('y', String(src.y + src.dimPx - 6));
    lbl.setAttribute('text-anchor', 'middle');
    lbl.setAttribute('class', 'inspected-move-label');
    lbl.textContent = `👁 Visión ${formatMeters(meters)} m`;
    svg.append(lbl);
  }
}

export function renderDmVisionRingsSvg(m, visionSources, enemySources = [], state = null) {
  const visionSvg = $('#mapVisionSvg');
  if (!visionSvg) return;
  visionSvg.replaceChildren();
  const hasWalls = Array.isArray(m.walls) && m.walls.length > 0;
  const shouldDraw = (m.lighting || 'day') !== 'day' || hasWalls;

  if (shouldDraw) {
    if (m.showVisionRings !== false) {
      visionSources.forEach(s => appendVisionShape(visionSvg, s, s.hasCarriedLight ? 'vision-ring-light' : 'vision-ring-dv'));
    }
    if (m.showEnemyVisionRings !== false) {
      enemySources.forEach(es => appendVisionShape(visionSvg, es, es.hasCarriedLight ? 'vision-ring-enemy-light' : 'vision-ring-enemy'));
    }
  }

  renderInspectedVision(visionSvg, state, visionSources, enemySources);
}
