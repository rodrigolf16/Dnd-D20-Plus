import { formatMeters } from '../../domain/shared/formatters.js';
import { getMapHeightMeters, getMapWidthMeters, setMapWidthMeters } from '../../domain/map/map-scale.js';
import { rotateMap90 } from '../../domain/map/map-rotation.js';
import { weldNearbyWallEndpoints } from '../../domain/map/wall-geometry.js';
import { openPlayerMapTab } from '../../infrastructure/extension/chrome-bridge.js';
import { broadcastStateThrottled, emitToast, getState, notify, saveState, uiState } from '../../application/store/encounter-store.js';
import { realignPlacedTokens } from '../../application/use-cases/map-actions.js';
import { cyclePlayerTurnsPanel, fitPlayerCamera, syncPlayerCamera } from '../../application/use-cases/tv-remote-actions.js';
import { $ } from '../shared/dom.js';
import { applyGridOverlayStyle } from '../shared/map-render-utils.js';
import { wireBgBoxDragAndResize, wireBgImageUploadAndControls } from './dm-map-bg-editor.js';
import { wireMapMarkerInlineForm } from './dm-map-marker-inline.js';
import { wireViewportPointerAndWheel } from './dm-map-pointer-tools.js';
import { initMapPrepController } from './dm-map-prep-controller.js';
import { initMapTurnsPanelEvents } from './dm-map-turns-panel.js';
import { fitMapToViewport, setMapTool, zoomMapAroundCenter } from './dm-map-viewport.js';
import { resetWallDraft, undoLastWallSegmentOrCurve } from './dm-map-wall-tool.js';
import { autoDetectWallsFromMapImage } from './dm-map-wall-auto.js';
import { initMapPresetsUi } from './dm-map-presets-ui.js';
import { initMapContextMenu } from './dm-map-context-menu.js';

export function initDmMapController() {
  wireBgBoxDragAndResize();
  wireBgImageUploadAndControls();
  wireMapMarkerInlineForm();
  wireViewportPointerAndWheel();
  initMapPrepController();
  initMapTurnsPanelEvents();
  initMapPresetsUi();
  initMapContextMenu();

  const handleRotate = clockwise => {
    const m = getState().map;
    rotateMap90(m, clockwise);
    saveState('map');
    requestAnimationFrame(() => fitMapToViewport());
    emitToast(`Mapa girado a ${m.rotation}°`);
  };
  $('#mapRotateLeftBtn')?.addEventListener('click', () => handleRotate(false));
  $('#mapRotateRightBtn')?.addEventListener('click', () => handleRotate(true));

  $('#mapClearBgBtn').addEventListener('click', () => {
    const m = getState().map;
    if (!m.bgImage) return;
    if (!confirm('¿Quitar la imagen de fondo del mapa?')) return;
    m.bgImage = ''; m.bgScale = 1; m.bgOffsetX = 0; m.bgOffsetY = 0;
    m.width = 1280; m.height = 840; m.natWidth = 1280; m.natHeight = 840; m.rotation = 0;
    if (uiState.mapTool === 'edit-bg') uiState.mapTool = 'pan';
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      chrome.storage.local.remove('rondaMapBgImage').catch(() => {});
    }
    saveState('map');
    fitMapToViewport();
    saveState();
    emitToast('Fondo del mapa eliminado');
  });

  $('#mapGridToggle').addEventListener('change', e => { getState().map.showGrid = e.target.checked; saveState('map'); });
  $('#mapGridColor')?.addEventListener('input', e => {
    const m = getState().map;
    m.gridColor = e.target.value || '#d2e2ae';
    applyGridOverlayStyle($('#mapGridOverlay'), m);
    broadcastStateThrottled();
  });
  $('#mapGridColor')?.addEventListener('change', () => saveState());
  $('#mapGridOpacity')?.addEventListener('input', e => {
    const m = getState().map;
    const pct = Math.max(0, Math.min(100, Number(e.target.value) || 0));
    m.gridOpacity = pct / 100;
    if ($('#mapGridOpacityVal')) $('#mapGridOpacityVal').textContent = `${pct}%`;
    applyGridOverlayStyle($('#mapGridOverlay'), m);
    broadcastStateThrottled();
  });
  $('#mapGridOpacity')?.addEventListener('change', () => saveState());
  $('#mapSharePlayersToggle')?.addEventListener('change', e => {
    const on = e.target.checked;
    getState().map.shareWithPlayers = on;
    saveState('map');
    emitToast(on ? '👁 Mapa compartido en la Pantalla de Jugadores' : '🔒 Modo preparación: mapa oculto en Pantalla de Jugadores');
  });
  $('#openPlayerMapQuickBtn')?.addEventListener('click', () => { saveState(); openPlayerMapTab(); });
  $('#mapSnapToggle').addEventListener('change', e => { getState().map.snap = e.target.checked; saveState(); });
  $('#mapTrackMoveToggle').addEventListener('change', e => { getState().map.trackMove = e.target.checked; saveState(); });

  $('#mapWidthMetersInput')?.addEventListener('change', e => {
    const targetM = parseFloat(e.target.value);
    if (!Number.isFinite(targetM) || targetM < 6) return;
    const m = getState().map;
    setMapWidthMeters(m, targetM);
    saveState('map');
    emitToast(`Escala ajustada: mapa de ${getMapWidthMeters(m)} × ${getMapHeightMeters(m)} m`);
  });

  $('#mapMetersPerSqSelect')?.addEventListener('change', e => {
    const m = getState().map;
    m.metersPerSquare = parseFloat(e.target.value) || 1.5;
    saveState('map');
    emitToast(`Escala: 1 casilla = ${formatMeters(m.metersPerSquare)} m`);
  });

  $('#mapGridSize').addEventListener('input', e => { getState().map.gridSize = Number(e.target.value) || 56; notify('map'); });
  $('#mapGridSize').addEventListener('change', () => saveState());
  $('#mapZoomIn').addEventListener('click', () => { zoomMapAroundCenter(1.15); saveState(); });
  $('#mapZoomOut').addEventListener('click', () => { zoomMapAroundCenter(1 / 1.15); saveState(); });
  $('#mapResetViewBtn').addEventListener('click', () => { fitMapToViewport(); saveState(); });
  $('#mapMeasureBtn').addEventListener('click', () => setMapTool('measure'));

  $('#mapWallAutoBtn')?.addEventListener('click', () => {
    resetWallDraft();
    autoDetectWallsFromMapImage($('#mapWallAutoThreshold')?.value || 28);
  });
  $('#mapWallAutoThreshold')?.addEventListener('input', e => {
    if ($('#mapWallAutoThresholdVal')) $('#mapWallAutoThresholdVal').textContent = String(e.target.value);
  });
  $('#mapWallFreehandBtn')?.addEventListener('click', () => { resetWallDraft(); setMapTool('wall-freehand'); });
  $('#mapWallDrawBtn')?.addEventListener('click', () => { resetWallDraft(); setMapTool('wall'); });
  $('#mapWallCurveBtn')?.addEventListener('click', () => { resetWallDraft(); setMapTool('wall-curve'); });
  $('#mapWallEraseBtn')?.addEventListener('click', () => { resetWallDraft(); setMapTool('wall-erase'); });
  $('#mapWallWeldBtn')?.addEventListener('click', () => {
    const m = getState().map;
    const count = weldNearbyWallEndpoints(m.walls || [], 14);
    if (!count) { emitToast('No se encontraron huecos cercanos para soldar'); return; }
    saveState('map');
    emitToast(`🔗 ${count} ${count === 1 ? 'esquina soldada' : 'esquinas soldadas'} sin fugas de visión`);
  });
  $('#mapWallUndoBtn')?.addEventListener('click', () => {
    resetWallDraft();
    undoLastWallSegmentOrCurve();
  });
  $('#mapWallClearBtn')?.addEventListener('click', () => {
    const m = getState().map;
    if (!m.walls?.length) return;
    if (!confirm(`¿Eliminar las ${m.walls.length} paredes del mapa?`)) return;
    resetWallDraft();
    m.walls = [];
    saveState('map');
    emitToast('Todas las paredes eliminadas');
  });

  $('#mapFogCoverBtn')?.addEventListener('click', () => setMapTool('fog-cover'));
  $('#mapFogRevealBtn')?.addEventListener('click', () => setMapTool('fog-reveal'));
  $('#mapFogBrushSize')?.addEventListener('input', e => { uiState.mapFogBrushRadius = Number(e.target.value) || 52; });
  $('#mapFogStrokeUndoBtn')?.addEventListener('click', () => {
    const m = getState().map;
    if (!m.fogStrokes?.length) { emitToast('No hay trazos manuales para deshacer'); return; }
    m.fogStrokes.pop();
    saveState('map');
    emitToast('Último trazo de niebla deshecho');
  });
  $('#mapFogStrokeClearBtn')?.addEventListener('click', () => {
    const m = getState().map;
    if (!m.fogStrokes?.length) { emitToast('No hay niebla manual pintada'); return; }
    if (!confirm('¿Limpiar toda la niebla manual dibujada?')) return;
    m.fogStrokes = [];
    saveState('map');
    emitToast('Niebla manual limpiada');
  });

  $('#mapResetPinsBtn').addEventListener('click', realignPlacedTokens);

  $('#mapLightingSelect').addEventListener('change', e => {
    getState().map.lighting = e.target.value;
    saveState('map');
    emitToast(`Iluminación cambiada: ${e.target.selectedOptions[0]?.textContent || e.target.value}`);
  });
  $('#mapFogToggle').addEventListener('change', e => { getState().map.fogEnabled = e.target.checked; saveState('map'); });
  $('#mapFogMemoryToggle').addEventListener('change', e => { getState().map.fogMemory = e.target.checked; saveState(); });
  const setDungeonVision = on => {
    getState().map.dmDungeonVision = !!on;
    saveState('map');
    emitToast(on
      ? '🏰 Modo Mazmorra: lo no recorrido queda desconocido y lo ya pasado queda explorado'
      : 'Modo normal: lo que está fuera de visión o detrás de paredes queda oscurecido pero visible');
  };
  $('#mapDungeonVisionBtn')?.addEventListener('click', () => setDungeonVision(!getState().map.dmDungeonVision));
  $('#mapLimitMoveBtn')?.addEventListener('click', () => {
    const m = getState().map;
    m.limitMovement = !m.limitMovement;
    saveState('map');
    emitToast(m.limitMovement ? '🔒 Movimiento limitado a los metros disponibles de cada ficha' : '🔓 Movimiento libre en el mapa');
  });
  $('#mapDmDungeonToggle')?.addEventListener('change', e => setDungeonVision(e.target.checked));
  $('#mapShowVisionRingsToggle').addEventListener('change', e => { getState().map.showVisionRings = e.target.checked; saveState('map'); });
  $('#mapShowEnemyVisionToggle')?.addEventListener('change', e => { getState().map.showEnemyVisionRings = e.target.checked; saveState('map'); });
  $('#mapResetFogBtn').addEventListener('click', () => {
    getState().map.fogResetStamp = Date.now();
    saveState();
    emitToast('Niebla de guerra reiniciada en la pantalla de jugadores');
  });

  $('#syncPlayerCameraBtn')?.addEventListener('click', syncPlayerCamera);
  $('#fitPlayerCameraBtn')?.addEventListener('click', fitPlayerCamera);
  $('#togglePlayerTurnsBtn')?.addEventListener('click', cyclePlayerTurnsPanel);
  $('#openPlayerMapBtn')?.addEventListener('click', () => {
    saveState();
    openPlayerMapTab();
    emitToast('Abriendo Pantalla de Jugadores (con Niebla de Guerra)…');
  });
}
