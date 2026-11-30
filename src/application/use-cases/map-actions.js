import { clampBgScale, computeStageDimensionsForImage, rotateMap90 } from '../../domain/map/map-rotation.js';
import { clampAllPlacedItemsToStage, clampToStage, ensureMapState, findFreeCellNear, snapCoords } from '../../domain/map/map-geometry.js';
import { getGridSizePx, metersToPx } from '../../domain/map/map-scale.js';
import { isBlockedByWalls } from '../../domain/map/map-walls.js';
import { getDefaultDarkvisionMeters } from '../../domain/map/vision-rules.js';
import { getDefaultEnemyDarkvisionMeters } from '../../domain/map/enemy-vision-rules.js';
import { emitToast, getState, saveState } from '../store/encounter-store.js';

export function ensureTokenPositions() {
  const state = getState();
  ensureMapState(state);
  const m = state.map;
  const gs = m.gridSize || 56;
  const validIds = new Set(state.combatants.map(c => c.id));
  Object.keys(m.tokens).forEach(id => { if (!validIds.has(id)) delete m.tokens[id]; });

  let pcIdx = 0;
  state.combatants.forEach(c => {
    const defDv = c.type === 'enemy' ? getDefaultEnemyDarkvisionMeters(c) : getDefaultDarkvisionMeters(c);
    if (m.tokens[c.id]) {
      if (m.tokens[c.id].darkvision === undefined) m.tokens[c.id].darkvision = defDv;
      else if (c.type !== 'enemy' && m.tokens[c.id].darkvision === 27 && defDv === 36) m.tokens[c.id].darkvision = 36;
      if (!m.tokens[c.id].light) m.tokens[c.id].light = 'none';
      if (c.largeFormActive) m.tokens[c.id].size = 2;
      return;
    }
    if (c.type === 'enemy') {
      m.tokens[c.id] = { x: 0, y: 0, size: 1, hidden: true, staged: true, darkvision: defDv, light: 'none' };
    } else {
      const col = 2 + Math.floor(pcIdx / 4);
      const row = 2 + (pcIdx % 4);
      m.tokens[c.id] = { x: col * gs + gs / 2, y: row * gs + gs / 2, size: 1, hidden: false, staged: false, darkvision: defDv, light: 'none' };
      pcIdx += 1;
    }
  });
}

export function pushTokenAway(attackerId, targetId, meters = 3) {
  const state = getState();
  const m = state.map;
  const a = m?.tokens?.[attackerId];
  const t = m?.tokens?.[targetId];
  if (!m || !a || !t || a.staged || t.staged) return false;
  const dx = t.x - a.x;
  const dy = t.y - a.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return false;
  const stepPx = metersToPx(meters, m);
  const rawX = t.x + (dx / dist) * stepPx;
  const rawY = t.y + (dy / dist) * stepPx;
  const next = snapCoords(rawX, rawY, m);
  if (isBlockedByWalls(t.x, t.y, next.x, next.y, m.walls || [])) return false;
  t.x = next.x;
  t.y = next.y;
  saveState('map');
  return true;
}

export function applyNewMapBackground(url, natW, natH) {
  const m = getState().map;
  const dims = computeStageDimensionsForImage(natW, natH);
  m.bgImage = url;
  m.bgScale = 1;
  m.bgOffsetX = 0;
  m.bgOffsetY = 0;
  m.rotation = 0;
  m.width = dims.width;
  m.height = dims.height;
  m.natWidth = dims.width;
  m.natHeight = dims.height;
  m.fogResetStamp = Date.now();
  clampAllPlacedItemsToStage(m);
  saveState('map');
}

export function clearMapBackground() {
  const m = getState().map;
  m.bgImage = '';
  m.bgScale = 1;
  m.bgOffsetX = 0;
  m.bgOffsetY = 0;
  m.rotation = 0;
  m.width = 1280;
  m.height = 840;
  m.natWidth = 1280;
  m.natHeight = 840;
  m.fogResetStamp = Date.now();
  clampAllPlacedItemsToStage(m);
  saveState('map');
  emitToast('Imagen de fondo quitada');
}

export function rotateMap(clockwise = true) {
  const m = getState().map;
  rotateMap90(m, clockwise);
  saveState('map');
  emitToast(`Mapa rotado ${clockwise ? '+90°' : '-90°'} (${m.rotation}°)`);
}

export function setMapBgScale(scaleVal) {
  const m = getState().map;
  m.bgScale = clampBgScale(scaleVal);
  saveState('mapBg');
}

export function resetMapBgTransform() {
  const m = getState().map;
  m.bgScale = 1;
  m.bgOffsetX = 0;
  m.bgOffsetY = 0;
  saveState('mapBg');
  emitToast('Imagen centrada al 100%');
}

export function realignPlacedTokens() {
  const state = getState();
  const m = state.map;
  const gs = getGridSizePx(m);
  let pcIdx = 0;
  let placedEnemyIdx = 0;
  state.combatants.forEach(c => {
    const tok = m.tokens[c.id];
    if (c.type === 'enemy') {
      if (!tok || tok.staged) return;
      const col = Math.max(2, Math.floor(m.width / gs) - 2 - Math.floor(placedEnemyIdx / 5));
      const row = 2 + (placedEnemyIdx % 5);
      tok.x = col * gs + gs / 2;
      tok.y = row * gs + gs / 2;
      placedEnemyIdx += 1;
    } else {
      const col = 2 + Math.floor(pcIdx / 4);
      const row = 2 + (pcIdx % 4);
      m.tokens[c.id] = {
        ...(tok || {}),
        x: col * gs + gs / 2,
        y: row * gs + gs / 2,
        size: c.largeFormActive ? 2 : (tok?.size || 1),
        hidden: !!tok?.hidden,
        staged: false,
        darkvision: tok?.darkvision ?? getDefaultDarkvisionMeters(c),
        light: tok?.light || 'none'
      };
      pcIdx += 1;
    }
  });
  saveState('map');
  emitToast('Pines en el mapa realineados (la reserva no se modificó)');
}

export function addMapMarker({ label, icon, color, dmOnly, x, y }) {
  const m = getState().map;
  const pos = clampToStage(x, y, m);
  m.markers.push({ id: `mk-${Date.now()}`, label, icon, color, dmOnly, x: pos.x, y: pos.y });
  saveState('map');
  emitToast(`Pin «${label}» colocado en el mapa`);
}

export function placeReserveEnemyAt(combatantId, x, y, reveal = true) {
  const state = getState();
  const c = state.combatants.find(xItem => xItem.id === combatantId);
  const m = state.map;
  const tok = m?.tokens?.[combatantId];
  if (!c || !m || !tok) return false;
  const raw = clampToStage(x, y, m);
  const pt = m.snap ? snapCoords(raw.x, raw.y, m) : raw;
  tok.x = pt.x;
  tok.y = pt.y;
  tok.staged = false;
  tok.hidden = !reveal;
  saveState('all');
  emitToast(reveal ? `📍 ${c.name} colocado en el mapa` : `📍 ${c.name} colocado en el mapa (oculto · solo DM)`);
  return true;
}

export function placeReserveEnemyOnMap(combatantId, reveal = true) {
  const state = getState();
  const m = state.map;
  const baseX = Number.isFinite(m?.viewportCenter?.x) ? m.viewportCenter.x : (m?.width || 1280) / 2;
  const baseY = Number.isFinite(m?.viewportCenter?.y) ? m.viewportCenter.y : (m?.height || 840) / 2;
  const tok = m?.tokens?.[combatantId];
  if (!m || !tok) return false;
  const pt = findFreeCellNear(m, baseX, baseY, tok.size || 1, combatantId, true);
  return placeReserveEnemyAt(combatantId, pt.x, pt.y, reveal);
}
