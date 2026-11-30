import { emitToast, getState, postVttMessage } from '../store/encounter-store.js';

export function syncPlayerCamera() {
  const m = getState().map;
  const center = m.viewportCenter;
  postVttMessage({
    type: 'SYNC_CAMERA',
    camera: {
      zoom: m.zoom,
      panX: m.panX,
      panY: m.panY,
      centerX: Number.isFinite(center?.x) ? center.x : null,
      centerY: Number.isFinite(center?.y) ? center.y : null
    }
  });
  emitToast('Cámara del TV enfocada en tu vista actual');
}

export function focusPlayerCameraAt(stageX, stageY) {
  const m = getState().map;
  postVttMessage({
    type: 'SYNC_CAMERA',
    camera: {
      zoom: m.zoom,
      panX: m.panX,
      panY: m.panY,
      centerX: Math.round(stageX),
      centerY: Math.round(stageY)
    }
  });
  emitToast('◎ Cámara del TV enfocada en ese punto');
}

export function fitPlayerCamera() {
  postVttMessage({ type: 'FIT_CAMERA' });
  emitToast('TV: mapa encuadrado completo');
}

export function cyclePlayerTurnsPanel() {
  postVttMessage({ type: 'TV_TOGGLE_TURNS' });
  emitToast('TV: columna de turnos alternada');
}
