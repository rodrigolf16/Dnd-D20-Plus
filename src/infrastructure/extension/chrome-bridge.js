export const DETACHED_VIEW_SPECS = {
  compendium: { path: 'index.html?detached=compendium', width: 470, height: 780 },
  'dice-log': { path: 'index.html?detached=dice-log', width: 440, height: 820 },
  scene: { path: 'index.html?detached=scene', width: 580, height: 720 },
  reserve: { path: 'index.html?detached=reserve', width: 460, height: 780 },
  encounter: { path: 'index.html?detached=encounter&shell=compact', width: 540, height: 820 }
};

export function isChromeExtension() {
  return typeof chrome !== 'undefined' && !!chrome.runtime?.id;
}

function sendRuntimeSafe(payload) {
  try {
    chrome.runtime.sendMessage(payload)?.catch?.(() => {});
  } catch {}
}

export function launchDualScreenWorkspace() {
  if (isChromeExtension()) {
    sendRuntimeSafe({ type: 'RONDA_LAUNCH_DUAL_SCREEN' });
  } else {
    window.open('player-map.html', 'ronda-player-map', 'width=1280,height=800');
  }
}

export function openPlayerMapTab() {
  if (isChromeExtension()) {
    sendRuntimeSafe({ type: 'RONDA_OPEN_PLAYER_MAP_TAB' });
  } else {
    window.open('player-map.html', 'ronda-player-map', 'width=1280,height=800');
  }
}

export function openDmMapTab() {
  focusMainDmTab('map');
}

export function focusMainDmTab(view = 'map') {
  if (isChromeExtension()) {
    sendRuntimeSafe({ type: 'RONDA_FOCUS_MAIN_DM', view });
  } else {
    window.open(`index.html?view=${view === 'encounter' ? 'encounter' : 'map'}`, 'ronda-main-dm');
  }
}

export function openDetachedView(keyOrPath, width, height) {
  const spec = DETACHED_VIEW_SPECS[keyOrPath];
  const key = spec ? keyOrPath : undefined;
  const path = spec ? spec.path : (keyOrPath || DETACHED_VIEW_SPECS.encounter.path);
  const w = Number(width) || spec?.width || 520;
  const h = Number(height) || spec?.height || 820;
  if (isChromeExtension()) {
    sendRuntimeSafe({ type: 'RONDA_OPEN_DETACHED_VIEW', key, path, width: w, height: h });
  } else {
    window.open(path, `ronda-detached-${key || 'panel'}`, `width=${w},height=${h}`);
  }
}

export function getWorkspaceStatus(onResult) {
  if (!isChromeExtension()) {
    onResult?.({ ok: true, hasDmTab: true, hasPlayerMap: false, openDetached: [] });
    return;
  }
  chrome.runtime.sendMessage({ type: 'RONDA_GET_WORKSPACE_STATUS' }, res => {
    if (chrome.runtime.lastError || !res?.ok) return;
    onResult?.(res);
  });
}

export function subscribeMainViewSwitch(onSwitch) {
  if (!isChromeExtension()) return;
  chrome.runtime.onMessage.addListener(msg => {
    if (msg?.type === 'RONDA_SWITCH_MAIN_VIEW' && msg.view) {
      onSwitch(msg.view);
    }
  });
}

export function openMobileGuidePreview(roomCode) {
  const localPath = `player.html?room=${encodeURIComponent(roomCode || '')}`;
  const url = isChromeExtension() ? chrome.runtime.getURL(localPath) : localPath;
  window.open(url, '_blank', 'width=430,height=840');
}

export function saveMobileRoomStatus(info) {
  if (!isChromeExtension() || !chrome.storage?.local) return;
  chrome.storage.local.set({
    rondaMobileStatus: {
      status: info?.status || 'idle',
      code: info?.code || '',
      count: info?.clients?.length || 0,
      updatedAt: Date.now()
    }
  }).catch(() => {});
}

export function requestNivel20Sync(onResult) {
  if (!isChromeExtension()) return;
  chrome.runtime.sendMessage({ type: 'RONDA_SYNC_FROM_NIVEL20' }, res => {
    if (chrome.runtime.lastError) {
      onResult({ ok: false, error: chrome.runtime.lastError.message });
      return;
    }
    onResult(res || { ok: false, error: 'Abre una ficha de personaje en nivel20.com primero' });
  });
}

export function subscribeNivel20Sync(onCharacters) {
  if (!isChromeExtension()) return;
  chrome.runtime.onMessage.addListener(msg => {
    if (msg?.type === 'RONDA_CHARACTERS_SYNCED' && Array.isArray(msg.characters)) {
      onCharacters(msg.characters);
      chrome.storage.local.remove('rondaPendingSync').catch(() => {});
    }
  });
  chrome.storage.local.get('rondaPendingSync', data => {
    const pending = data?.rondaPendingSync;
    if (pending?.characters?.length) {
      onCharacters(pending.characters);
      chrome.storage.local.remove('rondaPendingSync').catch(() => {});
    }
  });
}
