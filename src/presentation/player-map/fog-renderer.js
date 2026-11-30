import { $ } from '../shared/dom.js';
import { drawFogStrokePath } from '../shared/map-render-utils.js';

let exploredCanvas = null;
let exploredMapKey = '';
let lightMaskCanvas = null;

function ensureExploredCanvas(w, h, mapKey) {
  if (!exploredCanvas || exploredCanvas.width !== w || exploredCanvas.height !== h || exploredMapKey !== mapKey) {
    exploredCanvas = document.createElement('canvas');
    exploredCanvas.width = w;
    exploredCanvas.height = h;
    exploredMapKey = mapKey;
  }
}

function ensureLightMaskCanvas(w, h) {
  if (!lightMaskCanvas || lightMaskCanvas.width !== w || lightMaskCanvas.height !== h) {
    lightMaskCanvas = document.createElement('canvas');
    lightMaskCanvas.width = w;
    lightMaskCanvas.height = h;
  }
  const lctx = lightMaskCanvas.getContext('2d');
  lctx.clearRect(0, 0, w, h);
  return lctx;
}

function clipSourcePolygon(ctx, s) {
  if (!s.polygon || s.polygon.length < 3) return false;
  ctx.beginPath();
  ctx.moveTo(s.polygon[0].x, s.polygon[0].y);
  for (let i = 1; i < s.polygon.length; i += 1) {
    ctx.lineTo(s.polygon[i].x, s.polygon[i].y);
  }
  ctx.closePath();
  ctx.clip();
  return true;
}

function paintVisionSourcesOnMask(lctx, sources, gs) {
  sources.forEach(s => {
    if (s.dimPx <= 0) {
      if (s.selfOnly) {
        const selfR = Math.max(14, Math.round(gs * (s.tokenSize || 1) * 0.48));
        const g = lctx.createRadialGradient(s.x, s.y, selfR * 0.35, s.x, s.y, selfR);
        g.addColorStop(0, 'rgba(255,255,255,0.78)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        lctx.fillStyle = g;
        lctx.beginPath();
        lctx.arc(s.x, s.y, selfR, 0, Math.PI * 2);
        lctx.fill();
      }
      return;
    }
    lctx.save();
    clipSourcePolygon(lctx, s);
    const innerR = Math.max(4, Math.min(s.brightPx || s.dimPx * 0.45, s.dimPx * 0.85));
    const grad = lctx.createRadialGradient(s.x, s.y, innerR * 0.65, s.x, s.y, s.dimPx);
    grad.addColorStop(0, s.isDarkvisionOnly ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,1)');
    grad.addColorStop(0.68, s.isDarkvisionOnly ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.92)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    lctx.fillStyle = grad;
    lctx.beginPath();
    lctx.arc(s.x, s.y, s.dimPx, 0, Math.PI * 2);
    lctx.fill();
    lctx.restore();
  });
}

export function renderFogOfWar(st, sources) {
  const canvas = $('#playerFogCanvas');
  const m = st.map;
  const w = m.width || 1280;
  const h = m.height || 840;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  if (m.fogEnabled === false) return;

  const light = m.lighting || 'day';
  const isDungeon = !!m.dmDungeonVision;
  const walls = Array.isArray(m.walls) ? m.walls : [];
  const fogStrokes = Array.isArray(m.fogStrokes) ? m.fogStrokes : [];
  const hasAutoFog = isDungeon || light !== 'day' || !!m.fogInDaylight || walls.length > 0;
  if (!hasAutoFog && !fogStrokes.length) return;

  if (hasAutoFog) {
    const gs = m.gridSize || 56;
    const lctx = ensureLightMaskCanvas(w, h);
    paintVisionSourcesOnMask(lctx, sources, gs);

    const useMemory = isDungeon && m.fogMemory !== false;
    if (useMemory) {
      const mapKey = `${w}x${h}:${m.rotation || 0}:${(m.bgImage || '').slice(0, 40)}:${m.fogResetStamp || 0}`;
      ensureExploredCanvas(w, h, mapKey);
      const ectx = exploredCanvas.getContext('2d');
      ectx.drawImage(lightMaskCanvas, 0, 0);
    }

    const fogAlpha = isDungeon ? 0.985 : (light === 'day' ? 0.56 : light === 'dim' ? 0.6 : 0.66);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgba(6, 8, 7, ${fogAlpha})`;
    ctx.fillRect(0, 0, w, h);

    if (useMemory) {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = light === 'darkness' ? 0.34 : 0.42;
      ctx.filter = 'blur(6px)';
      ctx.drawImage(exploredCanvas, 0, 0);
      ctx.restore();
    }

    // Soft feathered carving eliminates harsh jagged cutouts and produces natural cave lighting
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.filter = 'blur(9px)';
    ctx.drawImage(lightMaskCanvas, 0, 0);
    ctx.restore();

    ctx.globalCompositeOperation = 'source-over';
    if (light === 'night' || light === 'darkness') {
      sources.forEach(s => {
        if (!s.hasCarriedLight || s.dimPx <= 0) return;
        ctx.save();
        clipSourcePolygon(ctx, s);
        const warm = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.dimPx);
        warm.addColorStop(0, 'rgba(255, 200, 115, 0.14)');
        warm.addColorStop(0.6, 'rgba(255, 175, 85, 0.06)');
        warm.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = warm;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.dimPx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }
  }

  fogStrokes.forEach(stStroke => {
    ctx.save();
    if (stStroke.mode === 'reveal') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,1)';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(6, 8, 7, 0.985)';
      ctx.strokeStyle = 'rgba(6, 8, 7, 0.985)';
    }
    drawFogStrokePath(ctx, stStroke);
    ctx.restore();
  });
}
