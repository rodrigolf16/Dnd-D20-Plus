import { computeVisionSources } from '../../domain/map/vision-rules.js';
import { $ } from '../shared/dom.js';
import { drawFogStrokePath } from '../shared/map-render-utils.js';

let dmExploredCanvas = null;
let dmExploredKey = '';
let dmLightMaskCanvas = null;
let rafPending = false;

function ensureDmExploredCanvas(w, h, key) {
  if (!dmExploredCanvas || dmExploredCanvas.width !== w || dmExploredCanvas.height !== h || dmExploredKey !== key) {
    dmExploredCanvas = document.createElement('canvas');
    dmExploredCanvas.width = w;
    dmExploredCanvas.height = h;
    dmExploredKey = key;
  }
}

function ensureDmLightMask(w, h) {
  if (!dmLightMaskCanvas || dmLightMaskCanvas.width !== w || dmLightMaskCanvas.height !== h) {
    dmLightMaskCanvas = document.createElement('canvas');
    dmLightMaskCanvas.width = w;
    dmLightMaskCanvas.height = h;
  }
  const lctx = dmLightMaskCanvas.getContext('2d');
  lctx.clearRect(0, 0, w, h);
  return lctx;
}

function clipPolygon(ctx, s) {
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

function shouldShowDmShroud(m) {
  if (!m || m.fogEnabled === false) return false;
  const walls = Array.isArray(m.walls) ? m.walls : [];
  return !!m.dmDungeonVision || (m.lighting || 'day') !== 'day' || walls.length > 0;
}

function paintDmVisionMask(lctx, sources, gs) {
  sources.forEach(s => {
    if (s.dimPx <= 0) {
      if (s.selfOnly) {
        const selfR = Math.max(16, Math.round(gs * (s.tokenSize || 1) * 0.55));
        const g = lctx.createRadialGradient(s.x, s.y, selfR * 0.4, s.x, s.y, selfR);
        g.addColorStop(0, 'rgba(255,255,255,0.9)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        lctx.fillStyle = g;
        lctx.beginPath();
        lctx.arc(s.x, s.y, selfR, 0, Math.PI * 2);
        lctx.fill();
      }
      return;
    }
    lctx.save();
    clipPolygon(lctx, s);
    const innerR = Math.max(6, Math.min(s.brightPx || s.dimPx * 0.45, s.dimPx * 0.85));
    const grad = lctx.createRadialGradient(s.x, s.y, innerR * 0.65, s.x, s.y, s.dimPx);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.72, 'rgba(255,255,255,0.92)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    lctx.fillStyle = grad;
    lctx.beginPath();
    lctx.arc(s.x, s.y, s.dimPx, 0, Math.PI * 2);
    lctx.fill();
    lctx.restore();
  });
}

function drawDmVisionShroud(ctx, state, sources) {
  const m = state.map;
  const w = m.width || 1280;
  const h = m.height || 840;
  const isDungeon = !!m.dmDungeonVision;
  const gs = m.gridSize || 56;
  const lctx = ensureDmLightMask(w, h);
  paintDmVisionMask(lctx, sources, gs);

  const useMemory = isDungeon && m.fogMemory !== false;
  if (useMemory) {
    const mapKey = `${w}x${h}:${m.rotation || 0}:${(m.bgImage || '').slice(0, 40)}:${m.fogResetStamp || 0}`;
    ensureDmExploredCanvas(w, h, mapKey);
    dmExploredCanvas.getContext('2d').drawImage(dmLightMaskCanvas, 0, 0);
  }

  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = isDungeon ? 'rgba(6, 9, 8, 0.72)' : 'rgba(6, 9, 8, 0.48)';
  ctx.fillRect(0, 0, w, h);

  if (useMemory) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = 0.42;
    ctx.filter = 'blur(5px)';
    ctx.drawImage(dmExploredCanvas, 0, 0);
    ctx.restore();
  }

  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.filter = 'blur(7px)';
  ctx.drawImage(dmLightMaskCanvas, 0, 0);
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
}

export function renderDmFogLayer(state, visionSources = null) {
  const m = state?.map;
  const canvas = $('#mapManualFogCanvas');
  if (!m || !canvas) return;
  const w = m.width || 1280;
  const h = m.height || 840;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  if (shouldShowDmShroud(m)) {
    const sources = Array.isArray(visionSources) ? visionSources : computeVisionSources(state);
    drawDmVisionShroud(ctx, state, sources);
  }

  const strokes = Array.isArray(m.fogStrokes) ? m.fogStrokes : [];
  strokes.forEach(st => {
    ctx.save();
    if (st.mode === 'reveal') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,1)';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(26, 18, 42, 0.52)';
      ctx.strokeStyle = 'rgba(26, 18, 42, 0.52)';
    }
    drawFogStrokePath(ctx, st);
    ctx.restore();
  });
}

export function refreshDmDungeonFogThrottled(state) {
  if (!shouldShowDmShroud(state?.map) || rafPending) return;
  rafPending = true;
  requestAnimationFrame(() => {
    rafPending = false;
    renderDmFogLayer(state);
  });
}
