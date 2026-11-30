import { clampBgScale, computeStageDimensionsForImage } from '../../domain/map/map-rotation.js';
import { clampAllPlacedItemsToStage } from '../../domain/map/map-geometry.js';
import {
  broadcastStateThrottled,
  emitToast,
  getState,
  saveState,
  uiState
} from '../../application/store/encounter-store.js';
import { $ } from '../shared/dom.js';
import {
  clientToStageCoords,
  fitMapToViewport,
  setMapTool,
  syncBgTransformVisual
} from './dm-map-viewport.js';

export function wireBgBoxDragAndResize() {
  const bgBox = $('#mapBgBox');
  if (!bgBox) return;

  bgBox.addEventListener('pointerdown', e => {
    if (uiState.mapTool !== 'edit-bg' || e.button !== 0) return;
    e.stopPropagation();
    const corner = e.target.closest('.bg-resize-handle')?.dataset.resizeCorner || null;
    const m = getState().map;
    const startPt = clientToStageCoords(e.clientX, e.clientY);

    if (corner) {
      bgBox.setPointerCapture(e.pointerId);
      const centerX = (m.width / 2) + (Number(m.bgOffsetX) || 0);
      const centerY = (m.height / 2) + (Number(m.bgOffsetY) || 0);
      const startDist = Math.max(24, Math.hypot(startPt.x - centerX, startPt.y - centerY));
      const origScale = clampBgScale(m.bgScale ?? 1);

      const onResize = ev => {
        const cur = clientToStageCoords(ev.clientX, ev.clientY);
        const curDist = Math.max(12, Math.hypot(cur.x - centerX, cur.y - centerY));
        m.bgScale = clampBgScale(origScale * (curDist / startDist));
        syncBgTransformVisual();
        broadcastStateThrottled();
      };
      const endResize = ev => {
        bgBox.releasePointerCapture(ev.pointerId);
        bgBox.removeEventListener('pointermove', onResize);
        bgBox.removeEventListener('pointerup', endResize);
        bgBox.removeEventListener('pointercancel', endResize);
        saveState();
      };
      bgBox.addEventListener('pointermove', onResize);
      bgBox.addEventListener('pointerup', endResize);
      bgBox.addEventListener('pointercancel', endResize);
      return;
    }

    bgBox.setPointerCapture(e.pointerId);
    bgBox.classList.add('dragging-bg');
    const origX = Number(m.bgOffsetX) || 0;
    const origY = Number(m.bgOffsetY) || 0;

    const onBgMove = ev => {
      const cur = clientToStageCoords(ev.clientX, ev.clientY);
      m.bgOffsetX = Math.round(origX + (cur.x - startPt.x));
      m.bgOffsetY = Math.round(origY + (cur.y - startPt.y));
      syncBgTransformVisual();
      broadcastStateThrottled();
    };
    const endBgMove = ev => {
      bgBox.classList.remove('dragging-bg');
      bgBox.releasePointerCapture(ev.pointerId);
      bgBox.removeEventListener('pointermove', onBgMove);
      bgBox.removeEventListener('pointerup', endBgMove);
      bgBox.removeEventListener('pointercancel', endBgMove);
      saveState('map');
    };
    bgBox.addEventListener('pointermove', onBgMove);
    bgBox.addEventListener('pointerup', endBgMove);
    bgBox.addEventListener('pointercancel', endBgMove);
  });
}

function applyLoadedMapImage(url, natW, natH, successToast) {
  const m = getState().map;
  const stage = computeStageDimensionsForImage(natW, natH, 1600, 720);
  m.width = stage.width;
  m.height = stage.height;
  m.natWidth = stage.width;
  m.natHeight = stage.height;
  m.bgScale = 1;
  m.bgOffsetX = 0;
  m.bgOffsetY = 0;
  m.rotation = 0;
  m.bgImage = url;
  clampAllPlacedItemsToStage(m);
  saveState('map');
  requestAnimationFrame(() => { fitMapToViewport(); saveState(); });
  emitToast(successToast(stage));
}

export function wireBgImageUploadAndControls() {
  $('#mapUploadBtn').addEventListener('click', () => $('#mapBgFileInput').click());
  $('#mapBgFileInput').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const natW = img.naturalWidth || img.width || 1280;
        const natH = img.naturalHeight || img.height || 840;
        const drawScale = Math.min(1, 1600 / Math.max(natW, natH));
        const drawW = Math.max(1, Math.round(natW * drawScale));
        const drawH = Math.max(1, Math.round(natH * drawScale));
        const canvas = document.createElement('canvas');
        canvas.width = drawW;
        canvas.height = drawH;
        canvas.getContext('2d').drawImage(img, 0, 0, drawW, drawH);
        applyLoadedMapImage(
          canvas.toDataURL('image/jpeg', 0.86),
          natW,
          natH,
          s => `Mapa cargado (${s.width}×${s.height}px) · Usá «✎ Alinear imagen» para moverlo o escalarlo`
        );
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  });

  const urlForm = $('#mapUrlInlineForm');
  const urlInput = $('#mapBgUrlInput');
  const hideUrlForm = () => { if (urlForm) urlForm.hidden = true; };

  $('#mapUrlBtn').addEventListener('click', () => {
    if (!urlForm) return;
    if (!urlForm.hidden) { hideUrlForm(); return; }
    const bg = getState().map.bgImage;
    if (urlInput) urlInput.value = bg && !bg.startsWith('data:') ? bg : '';
    urlForm.hidden = false;
    requestAnimationFrame(() => urlInput?.focus({ preventScroll: true }));
  });
  $('#mapUrlCancelBtn')?.addEventListener('click', hideUrlForm);

  const submitMapUrl = () => {
    const url = urlInput?.value.trim() || '';
    if (!url) { emitToast('Escribí una URL de imagen válida'); return; }
    const img = new Image();
    img.onload = () => {
      applyLoadedMapImage(url, img.naturalWidth || img.width || 1280, img.naturalHeight || img.height || 840,
        () => 'Imagen aplicada · Usá «✎ Alinear imagen» para moverla o escalarla');
      hideUrlForm();
    };
    img.onerror = () => {
      const m = getState().map;
      Object.assign(m, { bgImage: url, bgScale: 1, bgOffsetX: 0, bgOffsetY: 0, rotation: 0 });
      saveState('map');
      hideUrlForm();
      emitToast('URL aplicada (si no carga, revisá que sea un enlace directo a imagen)');
    };
    img.src = url;
  };
  $('#applyMapUrlBtn').addEventListener('click', submitMapUrl);
  urlInput?.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); submitMapUrl(); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hideUrlForm(); }
  });

  $('#mapEditBgBtn')?.addEventListener('click', () => setMapTool('edit-bg'));
  $('#mapBgDoneEditBtn')?.addEventListener('click', () => {
    uiState.mapTool = 'pan';
    saveState('map');
    emitToast('Cambios en la imagen guardados y bloqueados');
  });
  $('#mapBgScaleSlider')?.addEventListener('input', e => {
    getState().map.bgScale = clampBgScale(Number(e.target.value) / 100);
    syncBgTransformVisual();
    broadcastStateThrottled();
  });
  $('#mapBgScaleSlider')?.addEventListener('change', () => saveState());
  $('#mapBgScaleUpBtn')?.addEventListener('click', () => {
    const m = getState().map;
    m.bgScale = clampBgScale((Number(m.bgScale) || 1) + 0.1);
    saveState('map');
  });
  $('#mapBgScaleDownBtn')?.addEventListener('click', () => {
    const m = getState().map;
    m.bgScale = clampBgScale((Number(m.bgScale) || 1) - 0.1);
    saveState('map');
  });
  $('#mapBgResetTransformBtn')?.addEventListener('click', () => {
    const m = getState().map;
    m.bgScale = 1;
    m.bgOffsetX = 0;
    m.bgOffsetY = 0;
    saveState('map');
    emitToast('Imagen del mapa centrada al 100%');
  });
}
