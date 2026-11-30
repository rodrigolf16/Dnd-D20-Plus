import {
  focusMainDmTab,
  getWorkspaceStatus,
  openDetachedView,
  subscribeMainViewSwitch
} from '../../infrastructure/extension/chrome-bridge.js';
import {
  notify,
  postVttMessage,
  subscribeVttControl,
  uiState
} from '../../application/store/encounter-store.js';
import { $, $$ } from '../shared/dom.js';
import { setMainView } from './navigation-controller.js';
import { setEncounterCompactPane, setEncounterToolTab } from './encounter-view-controller.js';
import { setPrepDrawerOpen, syncMapPrepUi } from '../map/dm-map-prep-controller.js';
import { centerMapOnPoint, setMapTool } from '../map/dm-map-viewport.js';

const DETACHED_META = {
  compendium: { icon: '📖', label: 'Compendio', title: 'Compendio · Ronda DM' },
  'dice-log': { icon: '🎲', label: 'Dados y Registro', title: 'Dados y Registro · Ronda DM' },
  scene: { icon: '🎬', label: 'Estudio de Escena', title: 'Estudio de Escena · Ronda DM' },
  reserve: { icon: '📦', label: 'Reserva y Pines', title: 'Reserva y Pines · Ronda DM' },
  encounter: { icon: '⚔', label: 'Combate', title: 'Combate · Ronda DM' },
  companion: { icon: '◫', label: 'Barra Compañera', title: 'Barra Compañera · Ronda DM' }
};

const REMOTE_CANVAS_TOOLS = [
  ['#mapEditBgBtn', 'edit-bg'], ['#mapFogCoverBtn', 'fog-cover'],
  ['#mapFogRevealBtn', 'fog-reveal'], ['#mapWallDrawBtn', 'wall'], ['#mapWallEraseBtn', 'wall-erase']
];

export function resolveDetachedMode() {
  const params = new URLSearchParams(location.search);
  const explicit = params.get('detached');
  if (explicit && DETACHED_META[explicit]) return explicit;
  if (params.get('shell') === 'compact') return 'encounter';
  const def = document.body?.dataset?.defaultDetached;
  return def && DETACHED_META[def] ? def : null;
}

export function refreshOpenDetachedBadges() {
  getWorkspaceStatus(res => {
    const openSet = new Set(res?.openDetached || []);
    $$('[data-detach-view]').forEach(btn => {
      const isOpen = openSet.has(btn.dataset.detachView);
      btn.classList.toggle('is-window-open', isOpen);
      const badge = btn.querySelector('.win-open-dot');
      if (badge) badge.hidden = !isOpen;
    });
  });
}

function toggleSubTabs(selector, attr, activeKey) {
  $$(selector).forEach(btn => {
    const active = btn.dataset[attr] === activeKey;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
}

function setDetachedDiceSubTab(tab) {
  const next = tab === 'uses' ? 'uses' : 'log';
  uiState.detachedDiceSubTab = next;
  if ($('#encWorkbench')) $('#encWorkbench').dataset.diceSubTab = next;
  toggleSubTabs('#detachedDiceSubTabs [data-dice-sub]', 'diceSub', next);
}

function setDetachedReserveSubTab(tab) {
  const next = ['reserve', 'roster', 'markers'].includes(tab) ? tab : 'reserve';
  uiState.detachedReserveSubTab = next;
  if ($('#mapPrepReserveGrid')) $('#mapPrepReserveGrid').dataset.reserveSub = next;
  toggleSubTabs('#detachedReserveSubTabs [data-reserve-sub]', 'reserveSub', next);
}

function applyEffectiveDetachedPane(effectiveMode, onEnterMap) {
  document.body.dataset.detachedActive = effectiveMode;
  if (effectiveMode === 'scene' || effectiveMode === 'reserve') {
    setMainView('map', onEnterMap);
    const curTab = uiState.mapCombat.prepTab;
    uiState.mapCombat.prepTab = effectiveMode === 'reserve' ? 'reserve' : (curTab === 'reserve' ? 'scene' : curTab || 'scene');
    setPrepDrawerOpen(true);
    syncMapPrepUi();
    if (effectiveMode === 'reserve') setDetachedReserveSubTab(uiState.detachedReserveSubTab);
    return;
  }
  setMainView('encounter', onEnterMap);
  if (effectiveMode === 'compendium') {
    setEncounterToolTab('compendium');
  } else if (effectiveMode === 'dice-log') {
    setEncounterToolTab('dice');
    setDetachedDiceSubTab(uiState.detachedDiceSubTab);
  } else {
    document.body.classList.add('shell-compact');
    setEncounterCompactPane(effectiveMode === 'turn' ? 'turn' : (uiState.encounterUi.compactPane || 'turn'));
  }
}

function wireRemoteSceneBridge() {
  REMOTE_CANVAS_TOOLS.forEach(([sel, tool]) => {
    $(sel)?.addEventListener('click', () => {
      if (uiState.detachedMode !== 'scene') return;
      postVttMessage({ type: 'MAP_TOOL_SELECT', tool, brushRadius: uiState.mapFogBrushRadius });
      focusMainDmTab('map');
    });
  });
  $('#mapFogBrushSize')?.addEventListener('change', e => {
    if (uiState.detachedMode !== 'scene') return;
    postVttMessage({ type: 'MAP_TOOL_SELECT', brushRadius: Number(e.target.value) || 52 });
  });
}

function wireMainWindowReceivers(onEnterMap) {
  subscribeMainViewSwitch(view => setMainView(view, onEnterMap));
  subscribeVttControl(msg => {
    if (!msg) return;
    if (msg.type === 'DM_SWITCH_VIEW' && msg.view) setMainView(msg.view, onEnterMap);
    else if (msg.type === 'MAP_TOOL_SELECT') {
      if (Number.isFinite(msg.brushRadius)) uiState.mapFogBrushRadius = msg.brushRadius;
      if (msg.tool) { setMainView('map', onEnterMap); setPrepDrawerOpen(false); setMapTool(msg.tool); }
    } else if (msg.type === 'MAP_CENTER_POINT' && Number.isFinite(msg.x) && Number.isFinite(msg.y)) {
      setMainView('map', onEnterMap);
      centerMapOnPoint(msg.x, msg.y);
      notify('map');
    }
  });
  window.addEventListener('focus', refreshOpenDetachedBadges);
  refreshOpenDetachedBadges();
}

function wireContextualDetachTriggers() {
  $('#detachPrepViewBtn')?.addEventListener('click', () => {
    openDetachedView(uiState.mapCombat.prepTab === 'reserve' ? 'reserve' : 'scene');
    setTimeout(refreshOpenDetachedBadges, 250);
  });
  ['#detachReserveBtn', '#detachDiceLogBtn', '#detachCompendiumBtn'].forEach(sel => {
    $(sel)?.addEventListener('click', e => {
      const key = e.currentTarget?.dataset?.detachView;
      if (key) { openDetachedView(key); setTimeout(refreshOpenDetachedBadges, 250); }
    });
  });
}

export function initDetachedMode(mode, onEnterMap) {
  wireContextualDetachTriggers();
  if (!mode) { wireMainWindowReceivers(onEnterMap); return false; }

  const meta = DETACHED_META[mode] || DETACHED_META.encounter;
  uiState.detachedMode = mode;
  document.body.classList.add('detached-mode');
  document.body.dataset.detached = mode;
  document.title = meta.title;

  if ($('#detachedHeader')) $('#detachedHeader').hidden = false;
  if ($('#detachedTitle')) $('#detachedTitle').textContent = `${meta.icon} ${meta.label}`;
  $('#detachedFocusMapBtn')?.addEventListener('click', () => focusMainDmTab('map'));

  $$('#detachedDiceSubTabs [data-dice-sub]').forEach(b => b.addEventListener('click', () => setDetachedDiceSubTab(b.dataset.diceSub)));
  $$('#detachedReserveSubTabs [data-reserve-sub]').forEach(b => b.addEventListener('click', () => setDetachedReserveSubTab(b.dataset.reserveSub)));

  if (mode === 'companion') {
    if ($('#detachedCompanionTabs')) $('#detachedCompanionTabs').hidden = false;
    $$('#detachedCompanionTabs [data-companion-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.companionTab || 'dice-log';
        uiState.detachedCompanionTab = next;
        toggleSubTabs('#detachedCompanionTabs [data-companion-tab]', 'companionTab', next);
        applyEffectiveDetachedPane(next, onEnterMap);
      });
    });
    applyEffectiveDetachedPane(uiState.detachedCompanionTab || 'dice-log', onEnterMap);
  } else {
    applyEffectiveDetachedPane(mode, onEnterMap);
  }
  if (mode === 'scene') wireRemoteSceneBridge();
  return true;
}
