import { defaultMapState, ensureMapState } from '../../domain/map/map-geometry.js';
import {
  deleteMapPresetSlot,
  loadAllMapPresets,
  saveMapPresetSlot
} from '../../infrastructure/storage/map-presets-storage.js';
import { emitToast, getState, saveState } from '../store/encounter-store.js';
import { ensureTokenPositions } from './map-actions.js';

function cloneJson(val) {
  return JSON.parse(JSON.stringify(val));
}

export async function listSavedMapSlots() {
  return loadAllMapPresets();
}

export async function saveCurrentMapToSlot(slotId, name = '') {
  const state = getState();
  ensureMapState(state);
  const m = state.map;
  const cleanName = String(name || '').trim() || `Mapa ${slotId}`;
  const mapSnapshot = cloneJson(m);
  mapSnapshot.fogResetStamp = 0;

  const preset = {
    slotId,
    name: cleanName,
    savedAt: Date.now(),
    wallCount: Array.isArray(m.walls) ? m.walls.length : 0,
    lighting: m.lighting || 'day',
    dmDungeonVision: !!m.dmDungeonVision,
    hasBg: !!m.bgImage,
    map: mapSnapshot
  };

  await saveMapPresetSlot(slotId, preset);
  m.activePresetSlot = slotId;
  saveState();
  emitToast(`💾 «${cleanName}» guardado en Ranura ${slotId}`);
  return preset;
}

export async function renameSavedMapSlot(slotId, existingPreset, newName) {
  const cleanName = String(newName || '').trim();
  if (!cleanName || !existingPreset) return null;
  const updated = { ...existingPreset, name: cleanName };
  await saveMapPresetSlot(slotId, updated);
  emitToast(`✎ Ranura ${slotId} renombrada a «${cleanName}»`);
  return updated;
}

export async function clearSavedMapSlot(slotId) {
  await deleteMapPresetSlot(slotId);
  const m = getState().map;
  if (m && m.activePresetSlot === slotId) {
    m.activePresetSlot = null;
    saveState();
  }
  emitToast(`Ranura ${slotId} vaciada`);
}

export function applySavedMapPreset(preset) {
  if (!preset || !preset.map) return false;
  const state = getState();
  const prevShare = state.map?.shareWithPlayers !== false;
  const restored = { ...defaultMapState(), ...cloneJson(preset.map) };
  restored.shareWithPlayers = prevShare;
  restored.fogResetStamp = Date.now();
  restored.activePresetSlot = preset.slotId;

  const savedTokens = restored.tokens && typeof restored.tokens === 'object' ? restored.tokens : {};
  const nextTokens = {};
  (state.combatants || []).forEach(c => {
    if (savedTokens[c.id]) nextTokens[c.id] = cloneJson(savedTokens[c.id]);
  });
  restored.tokens = nextTokens;

  state.map = restored;
  ensureMapState(state);
  ensureTokenPositions();
  saveState('all');
  emitToast(`🗺 Mapa cargado: «${preset.name}»`);
  return true;
}
