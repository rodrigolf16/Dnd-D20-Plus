import { CONDITION_NAMES, CONDITIONS_2024 } from '../../data/rules/conditions.js';
import { openDetachedView } from '../../infrastructure/extension/chrome-bridge.js';
import { uiState, viewed } from '../../application/store/encounter-store.js';
import { toggleCondition } from '../../application/use-cases/hp-actions.js';
import { nextTurn, restoreTurnResources } from '../../application/use-cases/turn-flow.js';
import { $, $$ } from '../shared/dom.js';

function populateEncounterConditionSelect() {
  const sel = $('#encConditionSelect');
  if (!sel) return;
  sel.innerHTML = '<option value="">+ Estado…</option>'
    + CONDITION_NAMES.map(name => `<option value="${name}">${CONDITIONS_2024[name].icon} ${name}</option>`).join('');
}

export function setEncounterActionTab(tab) {
  uiState.encounterUi.actionTab = tab || 'weapons';
  $$('#encActionTabs [data-action-tab]').forEach(btn => {
    const active = btn.dataset.actionTab === uiState.encounterUi.actionTab;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  $$('[data-action-pane]').forEach(pane => {
    pane.hidden = pane.dataset.actionPane !== uiState.encounterUi.actionTab;
  });
}

export function setEncounterToolTab(tab) {
  uiState.encounterUi.toolTab = tab || 'dice';
  $$('#encToolTabs [data-tool-tab]').forEach(btn => {
    const active = btn.dataset.toolTab === uiState.encounterUi.toolTab;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  $$('[data-tool-pane]').forEach(pane => {
    pane.hidden = pane.dataset.toolPane !== uiState.encounterUi.toolTab;
  });
}

export function setEncounterCompactPane(pane) {
  const target = pane || 'turn';
  uiState.encounterUi.compactPane = target;
  const view = $('#encounterView');
  if (view) view.dataset.compactPane = target;
  $$('#encCompactBar [data-compact-pane]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.compactPane === target);
  });
  if (['dice', 'uses', 'compendium', 'log'].includes(target)) {
    setEncounterToolTab(target);
  }
}

export function wireEncounterViewEvents() {
  populateEncounterConditionSelect();

  $('#encConditionSelect')?.addEventListener('change', e => {
    const cond = e.target.value;
    const actor = viewed();
    if (cond && actor) toggleCondition(actor, cond);
    e.target.value = '';
  });

  $$('#encActionTabs [data-action-tab]').forEach(btn => {
    btn.addEventListener('click', () => setEncounterActionTab(btn.dataset.actionTab));
  });

  $$('#encToolTabs [data-tool-tab]').forEach(btn => {
    btn.addEventListener('click', () => setEncounterToolTab(btn.dataset.toolTab));
  });

  $$('#encCompactBar [data-compact-pane]').forEach(btn => {
    btn.addEventListener('click', () => setEncounterCompactPane(btn.dataset.compactPane));
  });

  $('#encBackToMapBtn')?.addEventListener('click', () => $('#mapNav')?.click());
  $('#encDetachBtn')?.addEventListener('click', () => {
    openDetachedView('encounter');
  });

  $('#encSwapInitBtn')?.addEventListener('click', () => $('#swapInitiativeBtn')?.click());
  $('#encNextTurnBtn')?.addEventListener('click', nextTurn);
  $('#encRestoreTurnBtn')?.addEventListener('click', restoreTurnResources);
  $('#encCompactNextBtn')?.addEventListener('click', nextTurn);
  $('#encCompactRestoreBtn')?.addEventListener('click', restoreTurnResources);
  $('#encCompactInitBtn')?.addEventListener('click', () => $('#editInitiative')?.click());

  setEncounterActionTab(uiState.encounterUi.actionTab);
  setEncounterToolTab(uiState.encounterUi.toolTab);
  setEncounterCompactPane(uiState.encounterUi.compactPane);
}
