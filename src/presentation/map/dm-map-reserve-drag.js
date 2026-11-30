import { clampToStage } from '../../domain/map/map-geometry.js';
import { emitToast, getState, saveState } from '../../application/store/encounter-store.js';
import { placeReserveEnemyAt } from '../../application/use-cases/map-actions.js';
import { $ } from '../shared/dom.js';
import { setPrepDrawerOpen } from './dm-map-prep-controller.js';
import { clientToStageCoords, snapCoord } from './dm-map-viewport.js';

let activeClickPlaceCleanup = null;

export function isReserveClickPlaceActive() {
  return Boolean(activeClickPlaceCleanup);
}

export function cancelReserveClickPlace() {
  if (activeClickPlaceCleanup) {
    activeClickPlaceCleanup();
    activeClickPlaceCleanup = null;
  }
}

export function startReserveClickPlace(combatant) {
  const vp = $('#mapViewport');
  if (!vp || !combatant) return false;
  cancelReserveClickPlace();
  setPrepDrawerOpen(false);
  vp.classList.add('pin-pick-mode');

  const badge = $('#mapDragDistance');
  if (badge) {
    badge.hidden = false;
    badge.textContent = `📍 Hacé clic en cualquier punto del mapa para ubicar a ${combatant.name} (Esc para cancelar)`;
  }

  const cleanup = () => {
    vp.classList.remove('pin-pick-mode');
    if (badge) badge.hidden = true;
    vp.removeEventListener('pointerdown', onDown, true);
    activeClickPlaceCleanup = null;
  };

  const onDown = e => {
    if (e.button !== 0) { cleanup(); return; }
    if (e.target.closest('#mapActionDock, .map-scale-bar, .map-status-legend')) return;
    e.preventDefault();
    e.stopPropagation();
    const raw = clientToStageCoords(e.clientX, e.clientY);
    const reveal = $('#mapRevealOnDropCheck') ? $('#mapRevealOnDropCheck').checked : true;
    cleanup();
    placeReserveEnemyAt(combatant.id, raw.x, raw.y, reveal);
  };

  vp.addEventListener('pointerdown', onDown, true);
  activeClickPlaceCleanup = cleanup;
  return true;
}

export function attachReserveDrag(el, combatant, tok) {
  el.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('button')) return;
    e.preventDefault();
    el.classList.add('dragging-reserve');
    document.body.classList.add('dragging-reserve-token');

    const vp = $('#mapViewport');
    const ghost = document.createElement('div');
    ghost.className = 'reserve-drag-ghost';
    if (combatant.avatar) {
      const img = document.createElement('img');
      img.src = combatant.avatar;
      img.alt = combatant.name;
      img.onerror = () => { img.remove(); ghost.textContent = combatant.name.slice(0, 1).toUpperCase(); };
      ghost.append(img);
    } else {
      ghost.textContent = combatant.name.slice(0, 1).toUpperCase();
    }
    const lbl = document.createElement('span');
    lbl.textContent = combatant.name;
    ghost.append(lbl);
    ghost.style.left = `${e.clientX}px`;
    ghost.style.top = `${e.clientY}px`;
    document.body.append(ghost);

    const isOverViewport = (cx, cy) => {
      if (!vp) return false;
      const r = vp.getBoundingClientRect();
      return cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom;
    };

    const onMove = ev => {
      ghost.style.left = `${ev.clientX}px`;
      ghost.style.top = `${ev.clientY}px`;
      vp?.classList.toggle('drop-ready', isOverViewport(ev.clientX, ev.clientY));
    };

    const onUp = ev => {
      el.classList.remove('dragging-reserve');
      document.body.classList.remove('dragging-reserve-token');
      vp?.classList.remove('drop-ready');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      ghost.remove();

      if (isOverViewport(ev.clientX, ev.clientY) && tok) {
        const m = getState().map;
        const raw = clientToStageCoords(ev.clientX, ev.clientY);
        let pt = clampToStage(raw.x, raw.y, m);
        if (m.snap) {
          pt = clampToStage(snapCoord(pt.x, m.gridSize, tok.size || 1), snapCoord(pt.y, m.gridSize, tok.size || 1), m);
        }
        const reveal = $('#mapRevealOnDropCheck') ? $('#mapRevealOnDropCheck').checked : true;
        tok.x = pt.x;
        tok.y = pt.y;
        tok.staged = false;
        tok.hidden = !reveal;
        saveState('all');
        emitToast(reveal ? `📍 ${combatant.name} colocado en el mapa` : `📍 ${combatant.name} colocado en el mapa (oculto · solo DM)`);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });
}
