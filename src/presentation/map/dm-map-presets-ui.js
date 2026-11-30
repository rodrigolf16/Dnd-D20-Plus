import { MAX_MAP_SLOTS } from '../../infrastructure/storage/map-presets-storage.js';
import { getState, subscribe } from '../../application/store/encounter-store.js';
import {
  applySavedMapPreset,
  clearSavedMapSlot,
  listSavedMapSlots,
  renameSavedMapSlot,
  saveCurrentMapToSlot
} from '../../application/use-cases/map-presets.js';
import { $ } from '../shared/dom.js';
import { fitMapToViewport } from './dm-map-viewport.js';
import { setPrepDrawerOpen } from './dm-map-prep-controller.js';
import { resetWallDraft } from './dm-map-wall-tool.js';

const LIGHT_ICONS = { day: '☀', dim: '🌆', night: '🌙', darkness: '⬛' };
let slotsCache = {};

function renderSlotCard(slotId, preset, activeSlot) {
  const card = document.createElement('div');
  const isActive = !!preset && activeSlot === slotId;
  card.className = `map-preset-card${preset ? ' is-filled' : ' is-empty'}${isActive ? ' is-active' : ''}`;

  const thumb = document.createElement('div');
  thumb.className = 'map-preset-thumb';
  if (preset?.map?.bgImage) {
    const img = document.createElement('img');
    img.src = preset.map.bgImage;
    img.alt = preset.name || `Mapa ${slotId}`;
    img.loading = 'lazy';
    thumb.append(img);
  } else {
    const emptyIcon = document.createElement('span');
    emptyIcon.className = 'map-preset-num';
    emptyIcon.textContent = preset ? '🗺' : String(slotId);
    thumb.append(emptyIcon);
  }

  if (isActive) {
    const pill = document.createElement('span');
    pill.className = 'map-preset-active-pill';
    pill.textContent = '● En uso';
    thumb.append(pill);
  }

  const info = document.createElement('div');
  info.className = 'map-preset-info';
  const title = document.createElement('b');
  title.textContent = preset ? preset.name : `Ranura ${slotId} (vacía)`;
  const meta = document.createElement('small');
  if (preset) {
    const lIco = LIGHT_ICONS[preset.lighting] || '☀';
    const parts = [lIco, preset.dmDungeonVision ? '🏰' : null, `${preset.wallCount || 0} par.`].filter(Boolean);
    meta.textContent = parts.join(' · ');
  } else {
    meta.textContent = 'Sin mapa guardado';
  }
  info.append(title, meta);

  const actions = document.createElement('div');
  actions.className = 'map-preset-actions';

  if (preset) {
    const loadBtn = document.createElement('button');
    loadBtn.type = 'button';
    loadBtn.className = 'primary-btn map-preset-btn';
    loadBtn.textContent = isActive ? '↺ Recargar' : '▶ Cargar';
    loadBtn.title = `Cargar «${preset.name}» en el tablero y en el TV`;
    loadBtn.addEventListener('click', () => {
      resetWallDraft();
      if (applySavedMapPreset(preset)) {
        requestAnimationFrame(() => fitMapToViewport());
        setPrepDrawerOpen(false);
        renderMapPresetsGrid();
      }
    });

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'mini-btn map-preset-ico-btn';
    saveBtn.textContent = '💾';
    saveBtn.setAttribute('aria-label', `Sobrescribir ranura ${slotId} con el mapa actual`);
    saveBtn.title = 'Actualizar esta ranura con el mapa actual';
    saveBtn.addEventListener('click', async () => {
      if (!confirm(`¿Actualizar «${preset.name}» (Ranura ${slotId}) con la configuración actual del mapa?`)) return;
      slotsCache[slotId] = await saveCurrentMapToSlot(slotId, preset.name);
      renderMapPresetsGrid();
    });

    const renBtn = document.createElement('button');
    renBtn.type = 'button';
    renBtn.className = 'mini-btn map-preset-ico-btn';
    renBtn.textContent = '✎';
    renBtn.setAttribute('aria-label', `Renombrar ranura ${slotId}`);
    renBtn.title = 'Cambiar nombre';
    renBtn.addEventListener('click', async () => {
      const next = prompt('Nombre para este mapa preparado:', preset.name);
      if (next == null) return;
      const updated = await renameSavedMapSlot(slotId, preset, next);
      if (updated) { slotsCache[slotId] = updated; renderMapPresetsGrid(); }
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'mini-btn map-preset-ico-btn danger-ico';
    delBtn.textContent = '×';
    delBtn.setAttribute('aria-label', `Vaciar ranura ${slotId}`);
    delBtn.title = 'Vaciar ranura';
    delBtn.addEventListener('click', async () => {
      if (!confirm(`¿Eliminar el mapa guardado «${preset.name}» de la Ranura ${slotId}?`)) return;
      await clearSavedMapSlot(slotId);
      delete slotsCache[slotId];
      renderMapPresetsGrid();
    });

    actions.append(loadBtn, saveBtn, renBtn, delBtn);
  } else {
    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'outline-btn map-preset-btn';
    saveBtn.textContent = '💾 Guardar aquí';
    saveBtn.title = `Guardar el mapa actual (imagen, cuadrícula, luz y paredes) en la Ranura ${slotId}`;
    saveBtn.addEventListener('click', async () => {
      const chosen = prompt(`Nombre para el mapa en Ranura ${slotId}:`, `Mapa ${slotId}`);
      if (chosen == null) return;
      slotsCache[slotId] = await saveCurrentMapToSlot(slotId, chosen);
      renderMapPresetsGrid();
    });
    actions.append(saveBtn);
  }

  card.append(thumb, info, actions);
  return card;
}

export function renderMapPresetsGrid() {
  const grid = $('#mapPresetsGrid');
  if (!grid) return;
  grid.replaceChildren();
  const activeSlot = getState()?.map?.activePresetSlot || null;
  let filled = 0;
  for (let id = 1; id <= MAX_MAP_SLOTS; id += 1) {
    if (slotsCache[id]) filled += 1;
    grid.append(renderSlotCard(id, slotsCache[id] || null, activeSlot));
  }
  const badge = $('#mapPresetsCount');
  if (badge) badge.textContent = `${filled}/${MAX_MAP_SLOTS}`;
}

export function initMapPresetsUi() {
  listSavedMapSlots().then(loaded => {
    slotsCache = loaded || {};
    renderMapPresetsGrid();
  }).catch(() => renderMapPresetsGrid());

  subscribe(scope => {
    if (scope === 'all' || scope === 'map') renderMapPresetsGrid();
  });
}
