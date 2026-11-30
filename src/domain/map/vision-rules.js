import { metersToPx } from './map-scale.js';
import { computeVisibilityPolygon, isBlockedByWalls } from './map-walls.js';
import { getManualFogStateAt } from './map-fog-strokes.js';

export function getDefaultDarkvisionMeters(c) {
  if (!c) return 0;
  const feats = [...(c.features || []), ...(c.feats || [])].join(' ').toLowerCase();
  const sp = String(c.species || '').toLowerCase();
  const cls = String(c.className || '').toLowerCase();
  if (/visi[oó]n en la umbra|acechador en la penumbra/i.test(`${feats} ${cls}`)) {
    const hasBaseDv = /visi[oó]n en la oscuridad/i.test(feats) || /elfo|semielfo|enano|gnomo|infernal|tiefling|orco|aasimar|drow/i.test(sp);
    return hasBaseDv ? 36 : 18;
  }
  if (/visi[oó]n en la oscuridad/i.test(feats)) return 18;
  if (/elfo|semielfo|enano|gnomo|infernal|tiefling|orco|aasimar|drow/i.test(sp)) return 18;
  return 0;
}

export function getTokenDarkvision(c, tok) {
  if (tok && typeof tok.darkvision === 'number' && Number.isFinite(tok.darkvision)) {
    return Math.max(0, tok.darkvision);
  }
  return getDefaultDarkvisionMeters(c);
}

export function getLightRadiusMeters(lightType) {
  switch (lightType) {
    case 'torch': return { bright: 6, dim: 12 };
    case 'lantern': return { bright: 9, dim: 18 };
    case 'candle': return { bright: 1.5, dim: 3 };
    case 'daylight': return { bright: 18, dim: 36 };
    default: return { bright: 0, dim: 0 };
  }
}

export function computeVisionSources(st) {
  const m = st.map;
  const light = m.lighting || 'day';
  const walls = Array.isArray(m.walls) ? m.walls : [];
  const sources = [];

  (st.combatants || []).forEach(c => {
    if (c.type === 'enemy') return;
    const tok = m.tokens?.[c.id];
    if (!tok || tok.hidden || tok.staged || c.hp <= 0) return;

    const dv = getTokenDarkvision(c, tok);
    const carried = getLightRadiusMeters(tok.light || 'none');
    let brightPx = 0;
    let dimPx = 0;
    let selfOnly = false;

    let visionMeters = 0;
    if (light === 'day') {
      // Always honor real map scale (metersToPx) so grid scale (1.5m/3m/6m) matches sight accurately
      visionMeters = m.dmDungeonVision
        ? Math.max(15, dv, carried.dim)
        : Math.max(24, dv, carried.dim);
      brightPx = metersToPx(Math.max(visionMeters * 0.65, carried.bright), m);
      dimPx = metersToPx(visionMeters, m);
    } else if (light === 'dim') {
      visionMeters = Math.max(carried.dim, dv > 0 ? dv : 6);
      brightPx = metersToPx(Math.max(carried.bright, dv > 0 ? dv * 0.75 : 0), m);
      dimPx = metersToPx(visionMeters, m);
    } else if (light === 'night') {
      visionMeters = Math.max(carried.dim, dv > 0 ? dv : 1.5);
      brightPx = metersToPx(carried.bright, m);
      dimPx = metersToPx(visionMeters, m);
    } else {
      // Total darkness (dungeon/cave): strictly darkvision or carried light; 0m darkvision sees 0m!
      visionMeters = Math.max(carried.dim, dv);
      brightPx = metersToPx(carried.bright, m);
      dimPx = metersToPx(visionMeters, m);
      if (dimPx <= 0) selfOnly = true;
    }

    const polygon = (walls.length && dimPx > 0)
      ? computeVisibilityPolygon(tok.x, tok.y, dimPx, walls)
      : null;

    sources.push({
      combatantId: c.id,
      x: tok.x,
      y: tok.y,
      brightPx,
      dimPx,
      visionMeters,
      darkvisionMeters: dv,
      selfOnly,
      tokenSize: Number(tok.size) || 1,
      polygon,
      isDarkvisionOnly: carried.bright === 0 && dv > 0 && (light === 'night' || light === 'darkness'),
      hasCarriedLight: carried.bright > 0
    });
  });

  (st.combatants || []).forEach(c => {
    if (c.type !== 'enemy') return;
    const tok = m.tokens?.[c.id];
    if (!tok || tok.hidden || tok.staged) return;
    const carried = getLightRadiusMeters(tok.light || 'none');
    if (carried.dim <= 0) return;
    const brightPx = metersToPx(carried.bright, m);
    const dimPx = metersToPx(carried.dim, m);
    const polygon = (walls.length && dimPx > 0) ? computeVisibilityPolygon(tok.x, tok.y, dimPx, walls) : null;
    sources.push({ x: tok.x, y: tok.y, brightPx, dimPx, selfOnly: false, polygon, isDarkvisionOnly: false, hasCarriedLight: true });
  });

  (m.markers || []).forEach(mk => {
    if (mk.dmOnly) return;
    const isLightMarker = mk.icon === '🔥' || /antorcha|fuego|fogata|luz|linterna|lámpara/i.test(mk.label || '');
    if (!isLightMarker) return;
    const brightPx = metersToPx(6, m);
    const dimPx = metersToPx(12, m);
    const polygon = (walls.length && dimPx > 0)
      ? computeVisibilityPolygon(mk.x, mk.y, dimPx, walls)
      : null;
    sources.push({ x: mk.x, y: mk.y, brightPx, dimPx, selfOnly: false, polygon, isDarkvisionOnly: false, hasCarriedLight: true });
  });

  return sources;
}

export function isPointVisibleToPlayers(x, y, st, sources) {
  const m = st.map;
  const fogOn = m.fogEnabled !== false;
  const light = m.lighting || 'day';
  const walls = Array.isArray(m.walls) ? m.walls : [];
  const fogStrokes = Array.isArray(m.fogStrokes) ? m.fogStrokes : [];

  if (fogOn && fogStrokes.length) {
    const manual = getManualFogStateAt(x, y, fogStrokes);
    if (manual === 'reveal') return true;
    if (manual === 'cover') return false;
  }

  if (!fogOn) return true;
  if (light === 'day' && !m.fogInDaylight && !m.dmDungeonVision && !walls.length) return true;

  for (const s of sources) {
    if (s.dimPx <= 0) continue;
    if (Math.hypot(x - s.x, y - s.y) <= s.dimPx) {
      if (!walls.length || !isBlockedByWalls(s.x, s.y, x, y, walls)) return true;
    }
  }
  return false;
}
