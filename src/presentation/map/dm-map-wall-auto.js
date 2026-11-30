import { clampBgScale } from '../../domain/map/map-rotation.js';
import { extractWallSegmentsFromMask } from '../../domain/map/wall-auto-trace.js';
import { emitToast, getState, saveState } from '../../application/store/encounter-store.js';
import { $ } from '../shared/dom.js';

function sampleMapToMask(img, m, step, threshold) {
  const w = Number(m.width) || 1280;
  const h = Number(m.height) || 840;
  const cols = Math.max(8, Math.ceil(w / step));
  const rows = Math.max(8, Math.ceil(h / step));
  const rot = ((Number(m.rotation) || 0) % 360 + 360) % 360;
  const swapped = rot === 90 || rot === 270;
  const natW = Number(m.natWidth) || (swapped ? h : w);
  const natH = Number(m.natHeight) || (swapped ? w : h);
  const bgScale = clampBgScale(m.bgScale ?? 1);
  const offX = Number(m.bgOffsetX) || 0;
  const offY = Number(m.bgOffsetY) || 0;

  const canvas = document.createElement('canvas');
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, cols, rows);

  ctx.save();
  ctx.scale(1 / step, 1 / step);
  ctx.translate(w / 2 + offX, h / 2 + offY);
  ctx.scale(bgScale, bgScale);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.drawImage(img, -natW / 2, -natH / 2, natW, natH);
  ctx.restore();

  const data = ctx.getImageData(0, 0, cols, rows).data;
  const mask = new Uint8Array(cols * rows);
  for (let i = 0; i < cols * rows; i += 1) {
    const p = i * 4;
    const a = data[p + 3];
    const lum = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
    mask[i] = (a < 128 || lum <= threshold) ? 1 : 0;
  }
  return { mask, cols, rows };
}

export function autoDetectWallsFromMapImage(threshold = 28) {
  const m = getState().map;
  const img = $('#mapBgImg');
  if (!m?.bgImage || !img || !img.complete || !img.naturalWidth) {
    emitToast('Cargá primero una imagen de mapa para detectar paredes automáticamente');
    return;
  }

  let sampled;
  try {
    const step = 6;
    sampled = sampleMapToMask(img, m, step, Number(threshold) || 28);
    const segs = extractWallSegmentsFromMask(sampled.mask, sampled.cols, sampled.rows, step, {
      simplifyEps: 8,
      minPerimeterPx: 48,
      groupId: 'auto-detect'
    });

    if (!segs.length) {
      emitToast('No se detectaron zonas oscuras de pared — subí el Umbral o usá ✏ Pared libre');
      return;
    }

    // Replace previous auto-detected walls while keeping any manually drawn walls/doors intact
    const manualWalls = (m.walls || []).filter(w => w.groupId !== 'auto-detect');
    m.walls = [...manualWalls, ...segs];
    saveState('map');
    emitToast(`✨ ${segs.length} tramos de pared detectados automáticamente (Deshacer para quitar)`);
  } catch {
    emitToast('No se pudo leer la imagen externa (CORS). Subila desde tu PC con «⇧ Subir imagen» o usá ✏ Pared libre');
  }
}
