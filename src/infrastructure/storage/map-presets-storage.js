const DB_NAME = 'ronda-dm-map-presets-v1';
const STORE_NAME = 'mapSlots';
const DB_VERSION = 1;
const FALLBACK_KEY = 'ronda-dm-map-presets-fallback-v1';

export const MAX_MAP_SLOTS = 5;

function openPresetsDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB no disponible'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'slotId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('No se pudo abrir IndexedDB'));
  });
}

function readFallbackAll() {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeFallbackAll(mapObj) {
  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(mapObj));
  } catch {}
}

export async function loadAllMapPresets() {
  try {
    const db = await openPresetsDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const bySlot = {};
        (req.result || []).forEach(item => {
          if (item && item.slotId >= 1 && item.slotId <= MAX_MAP_SLOTS) {
            bySlot[item.slotId] = item;
          }
        });
        resolve(bySlot);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return readFallbackAll();
  }
}

export async function saveMapPresetSlot(slotId, preset) {
  const record = { ...preset, slotId };
  try {
    const db = await openPresetsDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return record;
  } catch {
    const all = readFallbackAll();
    all[slotId] = record;
    writeFallbackAll(all);
    return record;
  }
}

export async function deleteMapPresetSlot(slotId) {
  try {
    const db = await openPresetsDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(slotId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const all = readFallbackAll();
    delete all[slotId];
    writeFallbackAll(all);
  }
}
