import { copyToClipboard } from '../../infrastructure/browser/clipboard.js';
import {
  launchDualScreenWorkspace,
  openDetachedView,
  openPlayerMapTab
} from '../../infrastructure/extension/chrome-bridge.js';
import { emitToast, getState, notify, saveState, uiState } from '../../application/store/encounter-store.js';
import { buildInitiativeSummaryText } from '../../application/use-cases/combat-log.js';
import { resetCombatRounds, toggleEncounterPause } from '../../application/use-cases/turn-flow.js';
import { $, $$, closeDialog } from '../shared/dom.js';
import { openTableHub } from './system-modals-controller.js';
import { refreshOpenDetachedBadges } from './detached-view-controller.js';
import { clearMapTargeting } from '../map/dm-map-combat-bar.js';

export function setSidebarOpen(open) {
  const isOpen = !!open;
  document.body.classList.toggle('sidebar-open', isOpen);
  const backdrop = $('#sidebarBackdrop');
  const toggleBtn = $('#sidebarToggleBtn');
  const sidebar = $('#dmSidebar');
  if (backdrop) backdrop.hidden = !isOpen;
  if (toggleBtn) toggleBtn.setAttribute('aria-expanded', String(isOpen));
  if (sidebar) sidebar.setAttribute('aria-hidden', String(!isOpen));
  if (isOpen) refreshOpenDetachedBadges();
}

export function setMainView(view, onEnterMap) {
  uiState.currentMainView = view === 'map' ? 'map' : 'encounter';
  const isMap = uiState.currentMainView === 'map';
  document.body.classList.toggle('bg3-map-mode', isMap);
  $('#encounterView').hidden = isMap;
  $('#mapView').hidden = !isMap;
  $('#encounterNav')?.classList.toggle('active', !isMap);
  $('#mapNav')?.classList.toggle('active', isMap);
  $('#mapNav')?.setAttribute('aria-current', isMap ? 'page' : 'false');
  $('#encounterNav')?.setAttribute('aria-current', !isMap ? 'page' : 'false');
  if (isMap && onEnterMap) onEnterMap();
}

export function wireNavigationEvents(onEnterMap) {
  $$('[data-close-dialog]').forEach(btn => btn.addEventListener('click', () => {
    const d = btn.closest('dialog');
    if (d) closeDialog(d);
  }));

  const closeAnd = fn => () => {
    setSidebarOpen(false);
    fn();
  };

  $('#sidebarToggleBtn')?.addEventListener('click', () => {
    setSidebarOpen(!document.body.classList.contains('sidebar-open'));
  });
  $('#sidebarCloseBtn')?.addEventListener('click', () => setSidebarOpen(false));
  $('#sidebarBackdrop')?.addEventListener('click', () => setSidebarOpen(false));

  $('#brandHome')?.addEventListener('click', e => {
    e.preventDefault();
    setSidebarOpen(false);
    setMainView('map', onEnterMap);
  });
  $('#combatAssistToggle')?.addEventListener('change', e => {
    const on = Boolean(e.target.checked);
    const st = getState();
    st.map.combatAssistMode = on;
    if (!on) {
      clearMapTargeting();
      st.livePreview = null;
      if (uiState.currentMainView !== 'map') setMainView('map', onEnterMap);
    }
    saveState('all');
    emitToast(on
      ? '⚔ Modo combate completo activado (ataques, conjuros y dados DM)'
      : '🗺 Modo mapa básico activado (vida, efectos y espacios de conjuro)');
  });

  $('#encounterNav')?.addEventListener('click', closeAnd(() => {
    setMainView('encounter', onEnterMap);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }));
  $('#mapNav')?.addEventListener('click', closeAnd(() => setMainView('map', onEnterMap)));

  $('#launchDualScreenBtn')?.addEventListener('click', closeAnd(() => launchDualScreenWorkspace()));
  $('#openTvFromSidebarBtn')?.addEventListener('click', closeAnd(() => openPlayerMapTab()));
  $$('#dmSidebar [data-detach-view]').forEach(btn => {
    btn.addEventListener('click', closeAnd(() => {
      openDetachedView(btn.dataset.detachView);
      setTimeout(refreshOpenDetachedBadges, 250);
    }));
  });

  $('#charactersNav')?.addEventListener('click', closeAnd(() => openTableHub('import')));
  $('#nivel20Nav')?.addEventListener('click', closeAnd(() => openTableHub('nivel20')));
  $('#manualsNav')?.addEventListener('click', closeAnd(() => openTableHub('import')));
  $('#helpBtn')?.addEventListener('click', closeAnd(() => openTableHub('help')));
  $('#campaignBtn')?.addEventListener('click', closeAnd(() => openTableHub('settings')));
  $('#mobileSyncTopBtn')?.addEventListener('click', () => setSidebarOpen(false));

  $('#shareBtn')?.addEventListener('click', closeAnd(() => {
    copyToClipboard(buildInitiativeSummaryText()).then(ok => ok && emitToast('Resumen de iniciativa copiado'));
  }));
  $('#resetRoundsBtn')?.addEventListener('click', closeAnd(() => {
    if (!confirm('¿Reiniciar las rondas a Ronda 1? Se mantienen el mapa, paredes, vida y enemigos.')) return;
    resetCombatRounds();
  }));
  $('#finishBtn')?.addEventListener('click', closeAnd(toggleEncounterPause));

  $('#swapInitiativeBtn')?.addEventListener('click', () => {
    uiState.swapMode = !uiState.swapMode;
    uiState.swapFirstId = null;
    $('#swapBannerText').textContent = 'Hacé clic en el primer combatiente en la lista de iniciativa y luego en el segundo para intercambiar sus puestos.';
    notify('headerAndInit');
  });
  $('#cancelSwapBtn')?.addEventListener('click', () => {
    uiState.swapMode = false;
    uiState.swapFirstId = null;
    notify('headerAndInit');
  });
}
