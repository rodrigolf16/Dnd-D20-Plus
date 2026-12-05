// Background service worker for Ronda DM Chrome Extension (Manifest V3)
importScripts('./window-manager.js');

const NIVEL20_EXTRACTOR_FILES = [
  'src/extension/nivel20/image-utils.js',
  'src/extension/nivel20/campaign-extractor.js',
  'src/extension/nivel20/sheet-extractor.js',
  'src/extension/nivel20/sync-entry.js'
];

chrome.runtime.onInstalled.addListener(() => {
  if (chrome.sidePanel?.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false }).catch(() => {});
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const type = message?.type;
  if (type === 'RONDA_LAUNCH_DUAL_SCREEN') {
    Promise.all([
      openOrFocusMainDmTab('map'),
      openOrFocusStandalonePopup('player-map.html', { width: 1280, height: 800 })
    ])
      .then(() => sendResponse({ ok: true }))
      .catch(err => sendResponse({ ok: false, error: err?.message }));
    return true;
  }
  if (type === 'RONDA_OPEN_FULL_TAB') {
    openOrFocusMainDmTab('encounter')
      .then(() => sendResponse({ ok: true }))
      .catch(err => sendResponse({ ok: false, error: err?.message }));
    return true;
  }
  if (type === 'RONDA_OPEN_DM_MAP_TAB') {
    openOrFocusMainDmTab('map')
      .then(() => sendResponse({ ok: true }))
      .catch(err => sendResponse({ ok: false, error: err?.message }));
    return true;
  }
  if (type === 'RONDA_FOCUS_MAIN_DM') {
    openOrFocusMainDmTab(message.view || 'map')
      .then(() => sendResponse({ ok: true }))
      .catch(err => sendResponse({ ok: false, error: err?.message }));
    return true;
  }
  if (type === 'RONDA_OPEN_PLAYER_MAP_TAB') {
    openOrFocusStandalonePopup('player-map.html', { width: 1280, height: 800 })
      .then(() => sendResponse({ ok: true }))
      .catch(err => sendResponse({ ok: false, error: err?.message }));
    return true;
  }
  if (type === 'RONDA_OPEN_MOBILE_GUIDE_TAB') {
    openOrFocusStandalonePopup('player.html', { width: 430, height: 840 })
      .then(() => sendResponse({ ok: true }))
      .catch(err => sendResponse({ ok: false, error: err?.message }));
    return true;
  }
  if (type === 'RONDA_OPEN_DETACHED_VIEW') {
    const keyOrPath = message.key || message.path || 'encounter';
    openOrFocusDetachedWindow(keyOrPath, message.width, message.height)
      .then(() => sendResponse({ ok: true }))
      .catch(err => sendResponse({ ok: false, error: err?.message }));
    return true;
  }
  if (type === 'RONDA_GET_WORKSPACE_STATUS') {
    getWorkspaceStatus()
      .then(sendResponse)
      .catch(err => sendResponse({ ok: false, error: err?.message }));
    return true;
  }
  if (type === 'RONDA_SYNC_FROM_NIVEL20') {
    syncActiveNivel20Tab(message.tabId)
      .then(result => sendResponse(result))
      .catch(err => sendResponse({ ok: false, error: err?.message || 'No se pudo leer la pestaña de Nivel20' }));
    return true;
  }
  if (type === 'RONDA_FETCH_NIVEL20_URL') {
    fetchNivel20Html(message.url)
      .then(sendResponse)
      .catch(err => sendResponse({ ok: false, error: err?.message || 'No se pudo descargar la ficha de Nivel20' }));
    return true;
  }
});

async function fetchNivel20Html(rawUrl) {
  const url = new URL(String(rawUrl || ''));
  if (url.protocol !== 'https:' || !/(^|\.)nivel20\.com$/i.test(url.hostname)) {
    return { ok: false, error: 'Solo se permiten enlaces de nivel20.com' };
  }
  const res = await fetch(url.href, { credentials: 'omit' });
  if (!res.ok) return { ok: false, error: `Nivel20 respondió HTTP ${res.status}` };
  return { ok: true, html: await res.text(), finalUrl: res.url || url.href };
}

async function resolveNivel20Tab(explicitTabId) {
  if (explicitTabId) {
    const tab = await chrome.tabs.get(explicitTabId).catch(() => null);
    if (tab && /nivel20\.com/i.test(tab.url || '')) return tab;
  }
  const activeTabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (activeTabs[0] && /nivel20\.com/i.test(activeTabs[0].url || '')) return activeTabs[0];

  const n20Tabs = await chrome.tabs.query({ url: ['https://nivel20.com/*', 'https://*.nivel20.com/*'] });
  return n20Tabs.find(t => /characters|personajes|character/i.test(t.url || '')) || n20Tabs[0] || null;
}

async function syncActiveNivel20Tab(explicitTabId) {
  const targetTab = await resolveNivel20Tab(explicitTabId);
  if (!targetTab || !targetTab.id) {
    return { ok: false, error: 'Abre primero una ficha de personaje en nivel20.com' };
  }

  const results = await chrome.scripting.executeScript({
    target: { tabId: targetTab.id },
    files: NIVEL20_EXTRACTOR_FILES
  });

  const extracted = results?.[results.length - 1]?.result;
  if (!extracted || !extracted.ok) {
    return { ok: false, error: extracted?.error || 'No se detectó una ficha o campaña visible en esa pestaña de Nivel20' };
  }

  const characters = extracted.mode === 'campaign'
    ? (extracted.characters || [])
    : (extracted.character ? [extracted.character] : []);

  if (!characters.length) {
    return { ok: false, error: 'No se encontraron personajes visibles para sincronizar.' };
  }

  await chrome.storage.local.set({
    rondaPendingSync: {
      timestamp: Date.now(),
      sourceUrl: targetTab.url,
      mode: extracted.mode || 'single',
      characters
    }
  });

  chrome.runtime.sendMessage({
    type: 'RONDA_CHARACTERS_SYNCED',
    mode: extracted.mode || 'single',
    characters,
    sourceUrl: targetTab.url
  }).catch(() => {});

  return { ok: true, mode: extracted.mode || 'single', characters, sourceUrl: targetTab.url };
}
