import { clampToStage } from '../../domain/map/map-geometry.js';
import { getState } from '../../application/store/encounter-store.js';
import { addMapMarker } from '../../application/use-cases/map-actions.js';
import { $, $$ } from '../shared/dom.js';

export function wireMapMarkerInlineForm() {
  const form = $('#mapMarkerInlineForm');
  const labelInput = $('#markerLabelInput');
  const iconInput = $('#markerIconSelect');
  const colorInput = $('#markerColorSelect');
  const dmOnlyCheck = $('#markerDmOnlyCheck');

  const selectIcon = icon => {
    if (iconInput) iconInput.value = icon;
    $$('#markerIconChips .marker-icon-chip').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.markerIcon === icon);
    });
  };

  const selectColor = color => {
    if (colorInput) colorInput.value = color;
    $$('#markerColorChips .marker-color-chip').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.markerColor === color);
    });
  };

  const openInlineMarker = () => {
    const prepDrawer = $('#mapPrepDrawer');
    if (prepDrawer?.hidden) $('#mapPrepToggleBtn')?.click();
    $('.prep-tab[data-prep-tab="reserve"]')?.click();
    if (!form) return;
    form.hidden = false;
    if (labelInput) labelInput.value = '';
    selectIcon('📍');
    selectColor('#d3b878');
    if (dmOnlyCheck) dmOnlyCheck.checked = false;
    requestAnimationFrame(() => labelInput?.focus({ preventScroll: true }));
  };

  const submitMarker = () => {
    const m = getState().map;
    const vp = $('#mapViewport');
    const center = vp && vp.clientWidth
      ? clampToStage((vp.clientWidth / 2 - m.panX) / m.zoom, (vp.clientHeight / 2 - m.panY) / m.zoom, m)
      : { x: m.width / 2, y: m.height / 2 };
    addMapMarker({
      label: labelInput?.value.trim() || 'Punto de interés',
      icon: iconInput?.value || '📍',
      color: colorInput?.value || '#d3b878',
      dmOnly: !!dmOnlyCheck?.checked,
      x: center.x,
      y: center.y
    });
    if (form) form.hidden = true;
  };

  $$('#markerIconChips .marker-icon-chip').forEach(btn => {
    btn.addEventListener('click', () => selectIcon(btn.dataset.markerIcon));
  });
  $$('#markerColorChips .marker-color-chip').forEach(btn => {
    btn.addEventListener('click', () => selectColor(btn.dataset.markerColor));
  });

  $('#mapAddMarkerBtn')?.addEventListener('click', openInlineMarker);
  $('#mapAddMarkerSideBtn')?.addEventListener('click', () => {
    if (form && !form.hidden) { form.hidden = true; return; }
    openInlineMarker();
  });
  $('#mapMarkerCancelBtn')?.addEventListener('click', () => { if (form) form.hidden = true; });
  $('#saveMapMarkerBtn')?.addEventListener('click', submitMarker);
  labelInput?.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); submitMarker(); }
    if (e.key === 'Escape' && form) { e.preventDefault(); e.stopPropagation(); form.hidden = true; }
  });
}
