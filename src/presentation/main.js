import {
  initStoreSync,
  saveState,
  subscribe,
  subscribeToast,
  uiState,
  viewed
} from '../application/store/encounter-store.js';
import { showToast } from './shared/dom.js';
import { mountDmApp } from './templates/mount-dm-app.js';
import { renderInspectBanner, renderTopAndSidebar } from './renderers/header-renderer.js';
import { renderInitiative } from './renderers/initiative-renderer.js';
import { renderCharacter } from './renderers/character-renderer.js';
import { renderCompendiumPanel, wireCompendiumEvents } from './renderers/character-compendium-renderer.js';
import { renderConditionBadges } from './renderers/turn-status-renderer.js';
import { renderActionGroups } from './renderers/action-groups-renderer.js';
import { renderTargets } from './renderers/targets-renderer.js';
import { renderLimitedUses, renderLog } from './renderers/uses-log-renderer.js';
import { renderPhysicalDicePool } from './renderers/dice-pool-renderer.js';
import { openActionModal, wireActionModalEvents } from './controllers/action-modal-controller.js';
import { setMainView, wireNavigationEvents } from './controllers/navigation-controller.js';
import { initDmKeyboardShortcuts } from './controllers/keyboard-shortcuts-controller.js';
import { initDetachedMode, resolveDetachedMode } from './controllers/detached-view-controller.js';
import { openHpDialog, openMovementDialog, wireCombatControlsEvents } from './controllers/combat-controls-controller.js';
import { wireEncounterViewEvents } from './controllers/encounter-view-controller.js';
import { wireCombatantModalsEvents } from './controllers/combatant-modals-controller.js';
import { initEnemyDefeatedPrompt } from './controllers/enemy-defeated-controller.js';
import { renderDmSavePromptBanner } from './controllers/save-prompt-controller.js';
import { wireSystemModalsEvents } from './controllers/system-modals-controller.js';
import { initDmSessionPrep } from './controllers/dm-session-prep-controller.js';
import { initMobileSyncController } from './controllers/mobile-sync-controller.js';
import { renderMapView } from './map/dm-map-renderer.js';
import { fitMapToViewport, syncBgTransformVisual } from './map/dm-map-viewport.js';
import { initDmMapController } from './map/dm-map-controller.js';

mountDmApp();

const actionHandlers = {
  openMovement: openMovementDialog,
  openActionModal
};

function renderAll() {
  renderTopAndSidebar();
  renderDmSavePromptBanner();
  renderInitiative();
  renderInspectBanner();
  renderCharacter(c => renderActionGroups(c, actionHandlers));
  renderCompendiumPanel();
  renderTargets(openHpDialog);
  renderLimitedUses();
  renderLog();
  renderPhysicalDicePool();
  if (uiState.currentMainView === 'map') renderMapView();
}

function handleStoreUpdate(scope) {
  if (scope === 'all') { renderAll(); return; }
  if (scope === 'header') { renderTopAndSidebar(); return; }
  if (scope === 'headerAndInit') {
    renderTopAndSidebar();
    renderInitiative();
    renderTargets(openHpDialog);
    if (uiState.currentMainView === 'map') renderMapView();
    return;
  }
  if (scope === 'initiative') {
    renderInitiative();
    renderTargets(openHpDialog);
    if (uiState.currentMainView === 'map') renderMapView();
    return;
  }
  if (scope === 'character') { renderCharacter(c => renderActionGroups(c, actionHandlers)); renderCompendiumPanel(); return; }
  if (scope === 'actions') { renderActionGroups(viewed(), actionHandlers); return; }
  if (scope === 'targets') { renderTargets(openHpDialog); renderPhysicalDicePool(); return; }
  if (scope === 'uses') { renderLimitedUses(); return; }
  if (scope === 'usesAndActions') { renderLimitedUses(); renderActionGroups(viewed(), actionHandlers); return; }
  if (scope === 'log') { renderLog(); return; }
  if (scope === 'dicePool') { renderPhysicalDicePool(); return; }
  if (scope === 'map') { renderMapView(); renderDmSavePromptBanner(); renderConditionBadges(viewed()); return; }
  if (scope === 'mapBg') { syncBgTransformVisual(); return; }
  renderAll();
}

const detachedMode = resolveDetachedMode();
const onEnterMapView = () => {
  renderMapView();
  if (!uiState.mapInitializedView && !detachedMode) {
    uiState.mapInitializedView = true;
    requestAnimationFrame(() => fitMapToViewport());
  }
};

subscribe(handleStoreUpdate);
subscribeToast(msg => showToast(msg, '#toast'));

wireNavigationEvents(onEnterMapView);
initDmKeyboardShortcuts({ onEnterMap: onEnterMapView });
wireEncounterViewEvents();
wireCompendiumEvents();
wireCombatControlsEvents();
wireActionModalEvents();
wireCombatantModalsEvents();
initEnemyDefeatedPrompt();
wireSystemModalsEvents();
initDmSessionPrep();
initDmMapController();
if (!detachedMode) initMobileSyncController();
initStoreSync({ isDetached: !!detachedMode });
renderAll();
if (!initDetachedMode(detachedMode, onEnterMapView)) {
  const params = new URLSearchParams(location.search);
  const viewParam = params.get('view');
  setMainView(viewParam === 'encounter' ? 'encounter' : 'map', onEnterMapView);
  saveState();
}
