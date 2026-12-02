import { emitToast, getState, notify, saveState, uiState } from '../../application/store/encounter-store.js';
import { $, $$, closeTopNonModalDialog, hasOpenOverlay } from '../shared/dom.js';
import { closeMapContextMenu, isMapContextMenuOpen } from '../map/dm-map-context-menu.js';
import { cancelPinInteractionPick, isPinInteractionPickActive } from '../map/dm-map-pin-pick.js';
import { setPrepDrawerOpen, toggleMapSide } from '../map/dm-map-prep-controller.js';
import { cancelReserveClickPlace, isReserveClickPlaceActive } from '../map/dm-map-reserve-drag.js';
import { fitMapToViewport, setMapTool, zoomMapAroundCenter } from '../map/dm-map-viewport.js';
import { confirmWallDraft, hasActiveWallDraft, resetWallDraft } from '../map/dm-map-wall-tool.js';
import { setMainView, setSidebarOpen } from './navigation-controller.js';
import { openTableHub } from './system-modals-controller.js';

const INLINE_FORM_IDS = [
  '#mapUrlInlineForm',
  '#mapMarkerInlineForm',
  '#customActionInlineForm',
  '#usesInlineForm'
];

export function isEditableTarget(el) {
  if (!el || !(el instanceof Element)) return false;
  if (el.isContentEditable) return true;
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
}

function closeOpenInlineForm() {
  for (const sel of INLINE_FORM_IDS) {
    const form = $(sel);
    if (form && !form.hidden) {
      form.hidden = true;
      return true;
    }
  }
  return false;
}

function handleEscapePriority(e) {
  if (isMapContextMenuOpen()) {
    closeMapContextMenu();
    return true;
  }
  if (isPinInteractionPickActive()) {
    cancelPinInteractionPick();
    return true;
  }
  if (isReserveClickPlaceActive()) {
    cancelReserveClickPlace();
    return true;
  }
  if (closeOpenInlineForm()) return true;
  if ($$('dialog[open]').some(d => d.matches(':modal'))) return false;
  if (closeTopNonModalDialog()) return true;
  if (document.body.classList.contains('sidebar-open')) {
    setSidebarOpen(false);
    return true;
  }
  if (uiState.currentMainView === 'map' && uiState.mapCombat.prepOpen) {
    setPrepDrawerOpen(false);
    return true;
  }
  if (uiState.currentMainView === 'map' && uiState.mapTool !== 'pan') {
    if (hasActiveWallDraft()) {
      resetWallDraft();
      emitToast('Trazo actual cancelado (pulsá Esc otra vez para salir)');
      return true;
    }
    uiState.mapTool = 'pan';
    notify('map');
    emitToast('Modo normal activado');
    return true;
  }
  return false;
}

function toggleDungeonModeShortcut() {
  const m = getState().map;
  if (!m) return;
  m.dmDungeonVision = !m.dmDungeonVision;
  saveState('map');
  emitToast(m.dmDungeonVision
    ? '🏰 Modo Mazmorra: lo no recorrido queda desconocido y lo ya pasado queda explorado'
    : 'Modo normal: lo que está fuera de visión o detrás de paredes queda oscurecido pero visible');
}

export function initDmKeyboardShortcuts({ onEnterMap } = {}) {
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (handleEscapePriority(e)) {
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }

    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (isEditableTarget(e.target) || isEditableTarget(document.activeElement)) return;
    if (hasOpenOverlay() || isMapContextMenuOpen()) return;

    const sidebarOpen = document.body.classList.contains('sidebar-open');
    if (e.key === 'm' || e.key === 'M') {
      if (!uiState.detachedMode) {
        e.preventDefault();
        setSidebarOpen(!sidebarOpen);
      }
      return;
    }
    if (sidebarOpen) return;

    if (!uiState.detachedMode) {
      if (e.key === '1') { setMainView('map', onEnterMap); return; }
      if (e.key === '2' && getState().map?.combatAssistMode) { setMainView('encounter', onEnterMap); return; }
      if (e.key === '?') { e.preventDefault(); openTableHub('help'); return; }
    }

    if (uiState.currentMainView !== 'map') return;
    if (e.key === 'Enter' && (uiState.mapTool === 'wall' || uiState.mapTool === 'wall-curve') && hasActiveWallDraft()) {
      e.preventDefault();
      confirmWallDraft();
    } else if (e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      setPrepDrawerOpen(!uiState.mapCombat.prepOpen);
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      setMapTool('measure');
    } else if (e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      toggleDungeonModeShortcut();
    } else if (e.key === '[') {
      toggleMapSide('left');
    } else if (e.key === ']') {
      toggleMapSide('right');
    } else if (e.key === '+' || e.key === '=') {
      zoomMapAroundCenter(1.15);
      saveState();
    } else if (e.key === '-') {
      zoomMapAroundCenter(1 / 1.15);
      saveState();
    } else if (e.key === '0') {
      fitMapToViewport();
      saveState();
    }
  }, true);
}
