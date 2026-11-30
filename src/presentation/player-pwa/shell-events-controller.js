import { $, $$, showToast } from '../shared/dom.js';
import {
  getLocalTracker,
  getSelectedCharacter,
  getTurnResources,
  isLiveConnected,
  persistLocalTrackers,
  pwaState,
  resetLocalTurnTracker
} from './pwa-state.js';

export function wirePlayerShellEvents({ onSelectPicker, onSwitchTab, onRenderApp, onRenderSpells, onRenderChecks, onRenderSpotlight }) {
  $('#switchCharBtn').addEventListener('click', onSelectPicker);
  $$('.nav-tab').forEach(btn => btn.addEventListener('click', () => onSwitchTab(btn.dataset.tab)));

  $$('.subtab-btn').forEach(btn => btn.addEventListener('click', () => {
    const sub = btn.dataset.subtab;
    pwaState.checksSubTab = sub;
    $$('.subtab-btn').forEach(b => {
      const active = b.dataset.subtab === sub;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    $$('.subtab-pane').forEach(p => p.classList.toggle('active', p.dataset.subpane === sub));
  }));

  $('#quickSwapWeaponBtn')?.addEventListener('click', () => {
    pwaState.quickSwapOpen = !pwaState.quickSwapOpen;
    onRenderApp();
  });

  $$('.res-chip').forEach(btn => btn.addEventListener('click', () => {
    const c = getSelectedCharacter();
    if (!c || isLiveConnected()) return;
    const loc = getLocalTracker(c);
    const k = btn.dataset.res;
    loc[k] = !loc[k];
    if (k === 'action') loc.attacksRemaining = loc.action ? loc.maxAttacks : 0;
    if (k === 'movement') loc.movementMeters = loc.movement ? (Number(c.speed) || 9) : 0;
    persistLocalTrackers();
    onRenderApp();
  }));

  $('#resetLocalTurnBtn').addEventListener('click', () => {
    const c = getSelectedCharacter();
    if (!c) return;
    resetLocalTurnTracker(c);
    pwaState.selectedMove = null;
    onRenderApp();
    showToast('Recursos restaurados para un nuevo turno', '#playerToast', 2600);
  });

  $('#togglePlanAheadBtn')?.addEventListener('click', () => {
    pwaState.planAhead = !pwaState.planAhead;
    onRenderApp();
  });

  $$('.filter-chip').forEach(btn => btn.addEventListener('click', () => {
    pwaState.spellFilter = btn.dataset.spellFilter;
    const c = getSelectedCharacter();
    if (c) onRenderSpells(c);
  }));

  $$('.mini-seg-btn').forEach(btn => btn.addEventListener('click', () => {
    pwaState.checkMode = btn.dataset.checkMode;
    onRenderSpotlight();
  }));

  $('#skillSearch').addEventListener('input', () => {
    const c = getSelectedCharacter();
    if (c) onRenderChecks(c);
  });

  return { getTurnResources };
}
