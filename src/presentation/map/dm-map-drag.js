import { formatMeters } from '../../domain/shared/formatters.js';
import { getEffectiveSpeed } from '../../domain/combat/condition-rules.js';
import { clampPointToMaxMoveMeters, clampToStage } from '../../domain/map/map-geometry.js';
import {
  activeTurnCombatant,
  broadcastStateThrottled,
  emitToast,
  getState,
  notify,
  saveState,
  uiState
} from '../../application/store/encounter-store.js';
import { addLog } from '../../application/use-cases/combat-log.js';
import { inspectCombatant } from '../../application/use-cases/turn-flow.js';
import { $ } from '../shared/dom.js';
import { calcGridDistanceMeters, clientToStageCoords, snapCoord } from './dm-map-viewport.js';
import { isMapTargetingActive } from './dm-map-range-overlay.js';
import { refreshDmDungeonFogThrottled } from './dm-dungeon-fog.js';
import { handlePinPickTargetClick, isPinInteractionPickActive } from './dm-map-pin-pick.js';

export { attachReserveDrag } from './dm-map-reserve-drag.js';

function getRemainingMoveMeters(combatant, state) {
  const raw = combatant.turnMovement ?? getEffectiveSpeed(combatant, state.round || 1);
  return Math.max(0, Number(raw) || 0);
}

function snapWithinLimit(x, y, origX, origY, maxMeters, m, tokenSize) {
  let sx = snapCoord(x, m.gridSize, tokenSize);
  let sy = snapCoord(y, m.gridSize, tokenSize);
  let snapped = clampToStage(sx, sy, m);
  if (calcGridDistanceMeters(origX, origY, snapped.x, snapped.y).meters > maxMeters + 0.05) {
    const step = m.gridSize || 56;
    const pullX = snapped.x > origX ? snapped.x - step : snapped.x < origX ? snapped.x + step : snapped.x;
    const pullY = snapped.y > origY ? snapped.y - step : snapped.y < origY ? snapped.y + step : snapped.y;
    snapped = clampPointToMaxMoveMeters(origX, origY, pullX, pullY, maxMeters, m);
  }
  return snapped;
}

export function attachTokenDrag(el, combatant, tok) {
  el.addEventListener('pointerdown', e => {
    if (e.button === 0 && isPinInteractionPickActive()) {
      e.preventDefault();
      e.stopPropagation();
      handlePinPickTargetClick(combatant, e.clientX, e.clientY);
      return;
    }
    if (uiState.mapTool !== 'pan' || e.button !== 0) return;
    e.stopPropagation();
    el.setPointerCapture(e.pointerId);
    el.classList.add('dragging');
    const startPt = clientToStageCoords(e.clientX, e.clientY);
    const origX = tok.x;
    const origY = tok.y;
    const initState = getState();
    const limitOn = !!initState.map?.limitMovement;
    const remMeters = getRemainingMoveMeters(combatant, initState);
    let movedPx = 0;

    const onMove = ev => {
      const m = getState().map;
      const cur = clientToStageCoords(ev.clientX, ev.clientY);
      const dx = cur.x - startPt.x;
      const dy = cur.y - startPt.y;
      movedPx = Math.hypot(dx, dy);

      let nextPt;
      let hitLimit = false;
      if (limitOn) {
        const res = clampPointToMaxMoveMeters(origX, origY, origX + dx, origY + dy, remMeters, m);
        nextPt = res;
        hitLimit = res.hitLimit;
      } else {
        nextPt = clampToStage(origX + dx, origY + dy, m);
      }

      tok.x = nextPt.x;
      tok.y = nextPt.y;
      el.style.left = `${tok.x}px`;
      el.style.top = `${tok.y}px`;
      const dist = calcGridDistanceMeters(origX, origY, tok.x, tok.y);
      const badge = $('#mapDragDistance');
      badge.hidden = false;
      if (limitOn) {
        badge.textContent = remMeters <= 0
          ? `⛔ ${combatant.name}: 0 m disponibles`
          : `🔒 ${combatant.name}: ${formatMeters(dist.meters)} / ${formatMeters(remMeters)} m${hitLimit ? ' (límite)' : ''}`;
      } else {
        badge.textContent = `${combatant.name}: ${formatMeters(dist.meters)} m (${dist.squares} casillas)`;
      }
      refreshDmDungeonFogThrottled(getState());
      broadcastStateThrottled();
    };

    const onUp = ev => {
      el.classList.remove('dragging');
      try { el.releasePointerCapture(ev.pointerId); } catch {}
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      $('#mapDragDistance').hidden = true;

      if (movedPx < 4) {
        const active = activeTurnCombatant();
        if (isMapTargetingActive() && active && combatant.id !== active.id) {
          uiState.mapCombat.targetId = combatant.id;
          getState().currentTargetId = combatant.id;
          notify('map');
          emitToast(`Objetivo marcado: ${combatant.name}`);
          return;
        }
        inspectCombatant(combatant.id);
        return;
      }

      const state = getState();
      const m = state.map;
      if (limitOn && remMeters <= 0) {
        tok.x = origX;
        tok.y = origY;
        el.style.left = `${origX}px`;
        el.style.top = `${origY}px`;
        emitToast(`⛔ ${combatant.name} no tiene más metros disponibles este turno`);
        return;
      }
      if (m.snap) {
        const snapped = limitOn
          ? snapWithinLimit(tok.x, tok.y, origX, origY, remMeters, m, tok.size || 1)
          : clampToStage(snapCoord(tok.x, m.gridSize, tok.size || 1), snapCoord(tok.y, m.gridSize, tok.size || 1), m);
        tok.x = snapped.x;
        tok.y = snapped.y;
      }

      const dist = calcGridDistanceMeters(origX, origY, tok.x, tok.y);
      if (limitOn && dist.meters > 0) {
        combatant.turnMovement = Math.max(0, Math.round((remMeters - dist.meters) * 10) / 10);
        combatant.turnMoved = true;
        if (combatant.turnState) combatant.turnState.movement = combatant.turnMovement > 0;
        addLog(combatant.name, `se mueve ${formatMeters(dist.meters)} m en el Mapa 2D`, `${formatMeters(combatant.turnMovement)} m restantes`, '⌁');
        emitToast(`${combatant.name} movido ${formatMeters(dist.meters)} m (quedan ${formatMeters(combatant.turnMovement)} m)`);
      }
      saveState('all');
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
  });
}

export function attachMarkerDrag(el, mk) {
  el.addEventListener('pointerdown', e => {
    if (uiState.mapTool !== 'pan' || e.button !== 0) return;
    e.stopPropagation();
    el.setPointerCapture(e.pointerId);
    el.classList.add('dragging');
    const startPt = clientToStageCoords(e.clientX, e.clientY);
    const origX = mk.x;
    const origY = mk.y;

    const onMove = ev => {
      const cur = clientToStageCoords(ev.clientX, ev.clientY);
      const clamped = clampToStage(origX + (cur.x - startPt.x), origY + (cur.y - startPt.y), getState().map);
      mk.x = clamped.x;
      mk.y = clamped.y;
      el.style.left = `${mk.x}px`;
      el.style.top = `${mk.y}px`;
    };

    const onUp = ev => {
      el.classList.remove('dragging');
      try { el.releasePointerCapture(ev.pointerId); } catch {}
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      saveState();
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
  });
}
