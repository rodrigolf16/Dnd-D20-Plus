import { byId, getState, uiState } from '../../application/store/encounter-store.js';
import { $ } from '../shared/dom.js';
import { buildGroundMenu, buildMarkerMenu, buildTokenMenu } from './dm-map-context-builders.js';
import { clientToStageCoords } from './dm-map-viewport.js';
import { hasActiveWallDraft } from './dm-map-wall-tool.js';

let menuEl = null;

function ensureMenuEl() {
  if (menuEl) return menuEl;
  menuEl = document.createElement('div');
  menuEl.id = 'mapContextMenu';
  menuEl.className = 'map-ctx-menu';
  menuEl.setAttribute('role', 'menu');
  menuEl.hidden = true;
  document.body.append(menuEl);
  return menuEl;
}

export function isMapContextMenuOpen() {
  return Boolean(menuEl && !menuEl.hidden);
}

export function closeMapContextMenu() {
  if (menuEl) menuEl.hidden = true;
}

function positionMenu(menu, clientX, clientY) {
  menu.hidden = false;
  const rect = menu.getBoundingClientRect();
  const x = Math.min(clientX, window.innerWidth - rect.width - 10);
  const y = Math.min(clientY, window.innerHeight - rect.height - 10);
  menu.style.left = `${Math.max(8, x)}px`;
  menu.style.top = `${Math.max(8, y)}px`;
}

export function showMapMenuAt(clientX, clientY, populateFn) {
  const menu = ensureMenuEl();
  menu.replaceChildren();
  populateFn(menu, closeMapContextMenu, { clientX, clientY });
  if (!menu.children.length) { menu.hidden = true; return; }
  positionMenu(menu, clientX, clientY);
}

export function initMapContextMenu() {
  const vp = $('#mapViewport');
  if (!vp) return;
  const menu = ensureMenuEl();

  vp.addEventListener('contextmenu', e => {
    if ((uiState.mapTool === 'wall' || uiState.mapTool === 'wall-curve') && hasActiveWallDraft()) return;
    if (e.target.closest('#mapActionDock, .map-scale-bar, .map-status-legend')) return;
    e.preventDefault();

    const tokenEl = e.target.closest('.map-token[data-token-id]');
    const markerEl = e.target.closest('.map-marker-pin[data-marker-id]');

    if (tokenEl) {
      const c = byId(tokenEl.dataset.tokenId);
      if (!c) return;
      showMapMenuAt(e.clientX, e.clientY, (root, close, coords) => buildTokenMenu(root, c, close, coords));
    } else if (markerEl) {
      const mk = (getState().map?.markers || []).find(x => x.id === markerEl.dataset.markerId);
      if (!mk) return;
      showMapMenuAt(e.clientX, e.clientY, (root, close) => buildMarkerMenu(root, mk, close));
    } else {
      const pt = clientToStageCoords(e.clientX, e.clientY);
      showMapMenuAt(e.clientX, e.clientY, (root, close) => buildGroundMenu(root, pt, close));
    }
  });

  document.addEventListener('pointerdown', e => {
    if (!menu.hidden && !menu.contains(e.target)) closeMapContextMenu();
  });
  vp.addEventListener('wheel', closeMapContextMenu, { passive: true });
  window.addEventListener('blur', closeMapContextMenu);
}
