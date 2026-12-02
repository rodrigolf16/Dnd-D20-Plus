import { getGridSizePx } from './map-scale.js';

export function defaultMapState() {
  return {
    bgImage: '',
    bgScale: 1,
    bgOffsetX: 0,
    bgOffsetY: 0,
    width: 1280,
    height: 840,
    natWidth: 1280,
    natHeight: 840,
    rotation: 0,
    gridSize: 56,
    gridColor: '#d2e2ae',
    gridOpacity: 0.28,
    shareWithPlayers: true,
    metersPerSquare: 1.5,
    showGrid: true,
    snap: true,
    trackMove: true,
    limitMovement: false,
    lighting: 'day',
    fogEnabled: true,
    fogMemory: true,
    dmDungeonVision: false,
    showVisionRings: true,
    showEnemyVisionRings: true,
    fogResetStamp: 0,
    zoom: 1,
    panX: 0,
    panY: 0,
    tokens: {},
    markers: [],
    walls: [],
    fogStrokes: []
  };
}

export function ensureMapState(obj) {
  if (!obj.map || typeof obj.map !== 'object') obj.map = defaultMapState();
  const def = defaultMapState();
  Object.keys(def).forEach(k => {
    if (obj.map[k] === undefined) obj.map[k] = def[k];
  });
  if (!obj.map.tokens || typeof obj.map.tokens !== 'object') obj.map.tokens = {};
  if (!Array.isArray(obj.map.markers)) obj.map.markers = [];
  if (!Array.isArray(obj.map.walls)) obj.map.walls = [];
  if (!Array.isArray(obj.map.fogStrokes)) obj.map.fogStrokes = [];
}

export function clampToStage(x, y, map) {
  return {
    x: Math.max(20, Math.min((map?.width || 1280) - 20, x)),
    y: Math.max(20, Math.min((map?.height || 840) - 20, y))
  };
}

export function clampAllPlacedItemsToStage(map) {
  if (!map) return;
  Object.values(map.tokens || {}).forEach(tok => {
    if (!tok || tok.staged) return;
    const p = clampToStage(tok.x, tok.y, map);
    tok.x = p.x;
    tok.y = p.y;
  });
  (map.markers || []).forEach(mk => {
    const p = clampToStage(mk.x, mk.y, map);
    mk.x = p.x;
    mk.y = p.y;
  });
}

export function snapCoords(x, y, map) {
  if (!map?.snap) return clampToStage(x, y, map);
  const gs = getGridSizePx(map);
  const sx = Math.floor(x / gs) * gs + gs / 2;
  const sy = Math.floor(y / gs) * gs + gs / 2;
  return clampToStage(sx, sy, map);
}

// Distancia de cuadrícula D&D 2024 (Chebyshev: diagonal = 1 casilla = 1,5 m)
export function computeDistanceMeters(x1, y1, x2, y2, map) {
  const gs = getGridSizePx(map);
  const mps = Number(map?.metersPerSquare) || 1.5;
  const dx = Math.abs(x2 - x1) / gs;
  const dy = Math.abs(y2 - y1) / gs;
  const squares = Math.max(dx, dy);
  return Math.round(squares * mps * 10) / 10;
}

export function clampPointToMaxMoveMeters(origX, origY, targetX, targetY, maxMeters, map) {
  const gs = getGridSizePx(map);
  const mps = Number(map?.metersPerSquare) || 1.5;
  const maxPx = Math.max(0, (Number(maxMeters) || 0) / mps) * gs;
  const rawDx = targetX - origX;
  const rawDy = targetY - origY;
  const clampedDx = Math.max(-maxPx, Math.min(maxPx, rawDx));
  const clampedDy = Math.max(-maxPx, Math.min(maxPx, rawDy));
  const hitLimit = Math.abs(rawDx) > maxPx + 0.5 || Math.abs(rawDy) > maxPx + 0.5;
  const pt = clampToStage(origX + clampedDx, origY + clampedDy, map);
  return { x: pt.x, y: pt.y, hitLimit };
}

export function findFreeCellNear(map, baseX, baseY, tokenSize = 1, excludeId = null, includeOrigin = false) {
  const gs = getGridSizePx(map);
  const step = gs * Math.max(1, Number(tokenSize) || 1);
  const placed = Object.entries(map?.tokens || {})
    .filter(([id, t]) => id !== excludeId && t && !t.staged)
    .map(([, t]) => t);
  const rings = [
    ...(includeOrigin ? [[0, 0]] : []),
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [-1, 1], [1, -1], [-1, -1],
    [2, 0], [-2, 0], [0, 2], [0, -2],
    [2, 1], [-2, 1], [1, 2], [-1, 2]
  ];
  let fallback = clampToStage(baseX + step, baseY, map);
  for (const [ox, oy] of rings) {
    const raw = clampToStage(baseX + ox * step, baseY + oy * step, map);
    const pt = map?.snap ? snapCoords(raw.x, raw.y, map) : raw;
    if (ox === rings[0][0] && oy === rings[0][1]) fallback = pt;
    const occupied = placed.some(p => Math.hypot(p.x - pt.x, p.y - pt.y) < gs * 0.45);
    if (!occupied) return pt;
  }
  return fallback;
}
