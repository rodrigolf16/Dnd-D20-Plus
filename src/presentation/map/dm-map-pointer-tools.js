import { formatMeters } from '../../domain/shared/formatters.js';
import {
  broadcastStateThrottled,
  getState,
  saveState,
  uiState
} from '../../application/store/encounter-store.js';
import { $ } from '../shared/dom.js';
import { renderDmManualFogCanvas } from './dm-map-overlays.js';
import {
  applyStageTransform,
  calcGridDistanceMeters,
  clientToStageCoords,
  zoomMapAroundPoint
} from './dm-map-viewport.js';
import {
  confirmWallDraft,
  eraseWallAtPoint,
  handleWallPointerDown,
  handleWallPointerMove,
  hasActiveWallDraft
} from './dm-map-wall-tool.js';
import { startFreehandWallDrag } from './dm-map-wall-freehand.js';

function startMeasureDrag(vp, e) {
  const p0 = clientToStageCoords(e.clientX, e.clientY);
  const svg = $('#mapMeasureSvg');
  const line = $('#mapMeasureLine');
  const c1 = $('#mapMeasureStart');
  const c2 = $('#mapMeasureEnd');
  const badge = $('#mapMeasureBadge');
  svg.hidden = false; badge.hidden = false;
  c1.setAttribute('cx', p0.x); c1.setAttribute('cy', p0.y);
  c2.setAttribute('cx', p0.x); c2.setAttribute('cy', p0.y);
  line.setAttribute('x1', p0.x); line.setAttribute('y1', p0.y);
  line.setAttribute('x2', p0.x); line.setAttribute('y2', p0.y);

  const onMove = ev => {
    const p1 = clientToStageCoords(ev.clientX, ev.clientY);
    c2.setAttribute('cx', p1.x); c2.setAttribute('cy', p1.y);
    line.setAttribute('x2', p1.x); line.setAttribute('y2', p1.y);
    const dist = calcGridDistanceMeters(p0.x, p0.y, p1.x, p1.y);
    badge.style.left = `${(p0.x + p1.x) / 2}px`;
    badge.style.top = `${(p0.y + p1.y) / 2}px`;
    badge.textContent = `${formatMeters(dist.meters)} m (${dist.squares} casillas)`;
  };
  const onEnd = ev => {
    vp.releasePointerCapture(ev.pointerId);
    vp.removeEventListener('pointermove', onMove);
    vp.removeEventListener('pointerup', onEnd);
    vp.removeEventListener('pointercancel', onEnd);
    setTimeout(() => { svg.hidden = true; badge.hidden = true; }, 1600);
  };
  vp.addEventListener('pointermove', onMove);
  vp.addEventListener('pointerup', onEnd);
  vp.addEventListener('pointercancel', onEnd);
}

function startFogBrushDrag(vp, e, mode) {
  const m = getState().map;
  const p0 = clientToStageCoords(e.clientX, e.clientY);
  const stroke = { mode, radius: uiState.mapFogBrushRadius, points: [{ x: Math.round(p0.x), y: Math.round(p0.y) }] };
  m.fogStrokes.push(stroke);
  renderDmManualFogCanvas(m);

  const onMove = ev => {
    const p = clientToStageCoords(ev.clientX, ev.clientY);
    const last = stroke.points[stroke.points.length - 1];
    if (Math.hypot(p.x - last.x, p.y - last.y) >= 8) {
      stroke.points.push({ x: Math.round(p.x), y: Math.round(p.y) });
      renderDmManualFogCanvas(m);
      broadcastStateThrottled();
    }
  };
  const onEnd = ev => {
    vp.releasePointerCapture(ev.pointerId);
    vp.removeEventListener('pointermove', onMove);
    vp.removeEventListener('pointerup', onEnd);
    vp.removeEventListener('pointercancel', onEnd);
    saveState('map');
  };
  vp.addEventListener('pointermove', onMove);
  vp.addEventListener('pointerup', onEnd);
  vp.addEventListener('pointercancel', onEnd);
}

export function wireViewportPointerAndWheel() {
  const vp = $('#mapViewport');
  vp.addEventListener('pointermove', e => handleWallPointerMove(e));

  vp.addEventListener('contextmenu', e => {
    if ((uiState.mapTool === 'wall' || uiState.mapTool === 'wall-curve') && hasActiveWallDraft()) {
      e.preventDefault();
      confirmWallDraft();
    }
  });

  vp.addEventListener('dblclick', e => {
    if (uiState.mapTool === 'wall' && hasActiveWallDraft()) {
      e.preventDefault();
      confirmWallDraft();
    }
  });

  vp.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    if (e.target.closest('#mapActionDock, .map-scale-bar')) return;
    if (uiState.mapTool === 'pan' && e.target.closest('.map-token, .map-marker-pin')) return;
    if (uiState.mapTool === 'edit-bg' && e.target.closest('#mapBgBox')) return;

    if (uiState.mapTool === 'wall' || uiState.mapTool === 'wall-curve') {
      handleWallPointerDown(e);
      return;
    }
    if (uiState.mapTool === 'wall-erase') {
      eraseWallAtPoint(e.clientX, e.clientY);
      return;
    }

    vp.setPointerCapture(e.pointerId);
    if (uiState.mapTool === 'wall-freehand') { startFreehandWallDrag(vp, e); return; }
    if (uiState.mapTool === 'measure') { startMeasureDrag(vp, e); return; }
    if (uiState.mapTool === 'fog-cover' || uiState.mapTool === 'fog-reveal') {
      startFogBrushDrag(vp, e, uiState.mapTool === 'fog-reveal' ? 'reveal' : 'cover');
      return;
    }

    vp.classList.add('panning');
    const startX = e.clientX; const startY = e.clientY;
    const m = getState().map;
    const origPanX = m.panX; const origPanY = m.panY;

    const onPan = ev => {
      m.panX = origPanX + (ev.clientX - startX);
      m.panY = origPanY + (ev.clientY - startY);
      applyStageTransform();
    };
    const endPan = ev => {
      vp.classList.remove('panning');
      vp.releasePointerCapture(ev.pointerId);
      vp.removeEventListener('pointermove', onPan);
      vp.removeEventListener('pointerup', endPan);
      vp.removeEventListener('pointercancel', endPan);
      saveState();
    };
    vp.addEventListener('pointermove', onPan);
    vp.addEventListener('pointerup', endPan);
    vp.addEventListener('pointercancel', endPan);
  });

  vp.addEventListener('wheel', e => {
    if (e.target.closest('#mapActionDock')) return;
    e.preventDefault();
    const rect = vp.getBoundingClientRect();
    zoomMapAroundPoint(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - rect.left, e.clientY - rect.top);
  }, { passive: false });
}
