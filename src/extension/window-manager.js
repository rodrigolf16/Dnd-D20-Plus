// Window & tab deduplication helpers for Ronda DM MV3 service worker

const DETACHED_PRESETS = {
  compendium: { path: 'index.html?detached=compendium', width: 470, height: 780 },
  'dice-log': { path: 'index.html?detached=dice-log', width: 440, height: 820 },
  scene: { path: 'index.html?detached=scene', width: 580, height: 720 },
  reserve: { path: 'index.html?detached=reserve', width: 460, height: 780 },
  encounter: { path: 'index.html?detached=encounter&shell=compact', width: 540, height: 820 }
};

function parseRondaTabKind(rawUrl) {
  const indexBase = chrome.runtime.getURL('index.html');
  const tvBase = chrome.runtime.getURL('player-map.html');
  const mobileBase = chrome.runtime.getURL('player.html');
  if (!rawUrl) return { kind: 'other' };
  if (rawUrl.startsWith(tvBase)) return { kind: 'tv' };
  if (rawUrl.startsWith(mobileBase)) return { kind: 'mobile' };
  if (!rawUrl.startsWith(indexBase)) return { kind: 'other' };
  try {
    const parsed = new URL(rawUrl);
    const detached = parsed.searchParams.get('detached');
    if (detached) return { kind: 'detached', key: detached };
    if (parsed.searchParams.get('shell') === 'compact') {
      return { kind: 'detached', key: 'encounter' };
    }
    return { kind: 'main', view: parsed.searchParams.get('view') || 'map' };
  } catch {
    return { kind: 'main', view: 'map' };
  }
}

async function focusTab(tab) {
  if (!tab) return null;
  await chrome.tabs.update(tab.id, { active: true });
  await chrome.windows.update(tab.windowId, { focused: true });
  return tab;
}

async function openOrFocusMainDmTab(view = 'map') {
  const safeView = view === 'encounter' ? 'encounter' : 'map';
  const dmTabs = await chrome.tabs.query({ url: chrome.runtime.getURL('index.html') + '*' });
  const mainTab = dmTabs.find(t => parseRondaTabKind(t.url).kind === 'main');
  if (mainTab) {
    await focusTab(mainTab);
    chrome.tabs.sendMessage(mainTab.id, {
      type: 'RONDA_SWITCH_MAIN_VIEW',
      view: safeView
    }).catch(() => {});
    return mainTab;
  }
  return chrome.tabs.create({ url: chrome.runtime.getURL(`index.html?view=${safeView}`) });
}

function resolveDetachedTarget(keyOrPath, customWidth, customHeight) {
  if (keyOrPath && DETACHED_PRESETS[keyOrPath]) {
    const p = DETACHED_PRESETS[keyOrPath];
    return {
      key: keyOrPath,
      path: p.path,
      width: Number(customWidth) || p.width,
      height: Number(customHeight) || p.height
    };
  }
  const fallbackPath = keyOrPath || DETACHED_PRESETS.encounter.path;
  let key = 'encounter';
  try {
    const u = new URL(fallbackPath, 'https://ronda.local/');
    key = u.searchParams.get('detached') || 'encounter';
  } catch {}
  const preset = DETACHED_PRESETS[key] || DETACHED_PRESETS.encounter;
  return {
    key,
    path: fallbackPath.includes('detached=') ? fallbackPath : preset.path,
    width: Number(customWidth) || preset.width,
    height: Number(customHeight) || preset.height
  };
}

async function openOrFocusDetachedWindow(keyOrPath, customWidth, customHeight) {
  const target = resolveDetachedTarget(keyOrPath, customWidth, customHeight);
  const dmTabs = await chrome.tabs.query({ url: chrome.runtime.getURL('index.html') + '*' });
  const existing = dmTabs.find(t => {
    const info = parseRondaTabKind(t.url);
    return info.kind === 'detached' && info.key === target.key;
  });
  if (existing) return focusTab(existing);
  return chrome.windows.create({
    url: chrome.runtime.getURL(target.path),
    type: 'popup',
    width: target.width,
    height: target.height
  });
}

async function openOrFocusStandalonePopup(path, { width = 1280, height = 800 } = {}) {
  const targetUrl = chrome.runtime.getURL(path);
  const basePattern = targetUrl.split('?')[0] + '*';
  const tabs = await chrome.tabs.query({ url: basePattern });
  if (tabs && tabs.length) return focusTab(tabs[0]);
  return chrome.windows.create({ url: targetUrl, type: 'popup', width, height });
}

async function getWorkspaceStatus() {
  const dmPattern = chrome.runtime.getURL('index.html') + '*';
  const tvPattern = chrome.runtime.getURL('player-map.html') + '*';
  const [dmTabs, tvTabs, activeTabs] = await Promise.all([
    chrome.tabs.query({ url: dmPattern }),
    chrome.tabs.query({ url: tvPattern }),
    chrome.tabs.query({ active: true, currentWindow: true })
  ]);
  const openDetachedSet = new Set();
  let hasDmTab = false;
  dmTabs.forEach(t => {
    const info = parseRondaTabKind(t.url);
    if (info.kind === 'main') hasDmTab = true;
    else if (info.kind === 'detached' && info.key) openDetachedSet.add(info.key);
  });
  return {
    ok: true,
    hasDmTab,
    hasPlayerMap: tvTabs.length > 0,
    openDetached: [...openDetachedSet],
    activeTabIsNivel20: /nivel20\.com/i.test(activeTabs?.[0]?.url || '')
  };
}
