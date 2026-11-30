import { emitToast, notify, uiState } from '../../application/store/encounter-store.js';
import { $, $$ } from '../shared/dom.js';
import { fitMapToViewport } from './dm-map-viewport.js';
import { resetWallDraft } from './dm-map-wall-tool.js';

const TOOL_LABELS = {
  'edit-bg': '✎ Alineando imagen',
  measure: '📏 Regla activa',
  wall: '🧱 Pared recta: clic a clic · clic der. para cortar',
  'wall-curve': '〰 Pared curva (1/3): clicá inicio y fin',
  'wall-freehand': '✏ Pared libre: arrastrá siguiendo el borde',
  'wall-erase': '🧹 Borrando paredes',
  'fog-cover': '🌑 Pintando niebla',
  'fog-reveal': '☀ Revelando niebla'
};

export function syncMapPrepUi() {
  const mc = uiState.mapCombat;
  const drawer = $('#mapPrepDrawer');
  const toggleBtn = $('#mapPrepToggleBtn');
  if (drawer) drawer.hidden = !mc.prepOpen;
  if (toggleBtn) toggleBtn.setAttribute('aria-expanded', String(!!mc.prepOpen));

  $$('[data-prep-tab]').forEach(btn => {
    const active = btn.dataset.prepTab === (mc.prepTab || 'scene');
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  $$('[data-prep-pane]').forEach(pane => {
    pane.hidden = pane.dataset.prepPane !== (mc.prepTab || 'scene');
  });
  const detachPrepBtn = $('#detachPrepViewBtn');
  if (detachPrepBtn) {
    const isRes = (mc.prepTab || 'scene') === 'reserve';
    detachPrepBtn.dataset.detachView = isRes ? 'reserve' : 'scene';
    detachPrepBtn.title = isRes
      ? 'Abrir Reserva y Pines en ventana flotante aparte'
      : 'Abrir Estudio de Escena en ventana flotante aparte';
  }

  const ws = $('#mapWorkspace');
  if (ws) {
    ws.classList.toggle('left-collapsed', !!mc.leftCollapsed);
    ws.classList.toggle('right-collapsed', !!mc.rightCollapsed);
  }
  const leftBtn = $('#toggleLeftDockBtn');
  const rightBtn = $('#toggleRightDockBtn');
  if (leftBtn) {
    leftBtn.setAttribute('aria-pressed', String(!!mc.leftCollapsed));
    leftBtn.textContent = mc.leftCollapsed ? '▸' : '◂';
  }
  if (rightBtn) {
    rightBtn.setAttribute('aria-pressed', String(!!mc.rightCollapsed));
    rightBtn.textContent = mc.rightCollapsed ? '◂' : '▸';
  }

  const tool = uiState.mapTool;
  const pill = $('#mapActiveToolPill');
  const lbl = $('#mapActiveToolLabel');
  if (pill) pill.hidden = tool === 'pan';
  if (lbl && TOOL_LABELS[tool]) lbl.textContent = TOOL_LABELS[tool];
}

export function setPrepDrawerOpen(open) {
  uiState.mapCombat.prepOpen = !!open;
  syncMapPrepUi();
}

export function toggleMapSide(side) {
  if (side === 'left') uiState.mapCombat.leftCollapsed = !uiState.mapCombat.leftCollapsed;
  else uiState.mapCombat.rightCollapsed = !uiState.mapCombat.rightCollapsed;
  syncMapPrepUi();
  requestAnimationFrame(() => fitMapToViewport());
}

export function initMapPrepController() {
  $('#mapPrepToggleBtn')?.addEventListener('click', () => {
    setPrepDrawerOpen(!uiState.mapCombat.prepOpen);
  });
  $('#mapPrepCloseBtn')?.addEventListener('click', () => setPrepDrawerOpen(false));

  $$('[data-prep-tab]').forEach(btn => btn.addEventListener('click', () => {
    uiState.mapCombat.prepTab = btn.dataset.prepTab || 'scene';
    syncMapPrepUi();
  }));

  ['#mapWallFreehandBtn', '#mapWallDrawBtn', '#mapWallCurveBtn', '#mapWallEraseBtn', '#mapFogCoverBtn', '#mapFogRevealBtn', '#mapEditBgBtn'].forEach(sel => {
    $(sel)?.addEventListener('click', () => {
      if (!uiState.detachedMode) setPrepDrawerOpen(false);
    });
  });

  $('#mapExitToolBtn')?.addEventListener('click', () => {
    resetWallDraft();
    uiState.mapTool = 'pan';
    notify('map');
    emitToast('Modo normal activado');
  });

  $('#toggleLeftDockBtn')?.addEventListener('click', () => toggleMapSide('left'));
  $('#toggleRightDockBtn')?.addEventListener('click', () => toggleMapSide('right'));
}
