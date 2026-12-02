import { getAbilityMod, getSkillBonus } from '../../domain/combat/combatant-stats.js';
import { hasFeature } from '../../domain/combat/combatant-features.js';
import { normalizeRoomCode } from '../../domain/sync/player-payload.js';
import {
  loadCachedSyncPayload,
  loadLastRoomCode,
  loadSelectedCharId,
  saveLastRoomCode,
  saveSelectedCharId
} from '../../infrastructure/storage/player-pwa-storage.js';
import { $, $$ } from '../shared/dom.js';
import { mountPlayerApp } from './templates/mount-player-app.js';
import {
  getAllCharacters,
  getSelectedCharacter,
  getTurnResources,
  isLiveConnected,
  pwaState
} from './pwa-state.js';
import { renderPicker, showScreen } from './picker-renderer.js';
import { renderPlayerHeaderAndVitals } from './header-vitals-renderer.js';
import { renderActiveMovePanel } from './turn-active-move-renderer.js';
import { renderTurnChooser } from './turn-chooser-renderer.js';
import { wireTurnWizardEvents } from './turn-wizard-controller.js';
import { renderSpellsTab } from './spells-tab-renderer.js';
import { renderInventoryTab, wireInventoryFormEvents } from './inventory-tab-renderer.js';
import { renderChecksTab, renderSheetTab, renderSpotlight } from './checks-sheet-renderer.js';
import { initPlayerSyncController, updateSyncBadges } from './sync-controller.js';
import { wirePlayerShellEvents } from './shell-events-controller.js';
import { wireMobileSessionPrep } from './session-prep-controller.js';

mountPlayerApp();

let lastActiveDiceMeta = null;

function renderTurnTab(c, res) {
  renderTurnChooser(c, res, move => {
    pwaState.selectedMove = move;
    pwaState.quickSwapOpen = false;
    if (move.autoRollMode) pwaState.rollMode = move.autoRollMode;
    if (isLiveConnected()) {
      const tgt = (c.visibleTargets || []).find(t => t.id === pwaState.selectedTargetId) || null;
      pwaState.liveClient.sendPlayerPreview({
        characterId: c.id, characterName: c.name, targetId: tgt?.id || '', targetName: tgt?.name || '',
        weaponName: move.weaponName || '', spellName: move.spellName || '', title: move.title || '', kind: move.kind
      });
    }
    renderTurnTab(c, res);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, renderPlayerApp);
  lastActiveDiceMeta = renderActiveMovePanel(c, () => renderTurnTab(c, res));
}

function activateSpellInTurnTab(move) {
  pwaState.selectedMove = move;
  switchTab('turn');
  renderPlayerApp();
}

function renderPlayerApp() {
  const c = getSelectedCharacter();
  if (!c) {
    showScreen('picker');
    renderPicker(selectCharacter);
    return;
  }
  const res = getTurnResources(c);
  renderPlayerHeaderAndVitals(c, res);
  renderTurnTab(c, res);
  renderSpellsTab(c, activateSpellInTurnTab);
  renderInventoryTab(c, renderPlayerApp);
  renderChecksTab(c);
  renderSheetTab(c);
}

function selectCharacter(id) {
  pwaState.selectedCharId = id;
  pwaState.selectedMove = null;
  pwaState.quickSwapOpen = false;
  saveSelectedCharId(id);
  const c = getSelectedCharacter();
  if (c) {
    pwaState.classMods = {
      huntersMark: !!c.markedTargetName,
      dreadfulStrike: false,
      rage: !!c.raging,
      reckless: !!c.turnRecklessActive,
      frenzy: !!(c.raging && c.turnRecklessActive),
      sneakAttack: hasFeature(c, /ataque furtivo/i),
      steadyAim: !!c.steadyAimActive
    };
    pwaState.rollMode = (c.turnRecklessActive || c.steadyAimActive) ? 'advantage' : 'normal';
    pwaState.critMode = false;
    const perc = getSkillBonus(c, 'Percepción') ?? c.perception ?? getAbilityMod(c, 'Sab');
    pwaState.selectedCheck = { label: 'Percepción', bonus: perc, kind: 'Habilidad' };
  }
  pwaState.liveClient?.sendHello();
  showScreen('player');
  renderPlayerApp();
}

const liveClient = initPlayerSyncController({
  onRenderApp: renderPlayerApp,
  onRenderPicker: () => renderPicker(selectCharacter)
});

function switchTab(tab) {
  pwaState.activeTab = tab;
  $$('.nav-tab').forEach(t => {
    const active = t.dataset.tab === tab;
    t.classList.toggle('active', active);
    t.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  $$('.tab-pane').forEach(p => p.classList.toggle('active', p.dataset.pane === tab));
  const c = getSelectedCharacter();
  if (c) renderTurnTab(c, getTurnResources(c));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

wireTurnWizardEvents({
  liveClient,
  getActiveDiceMeta: () => lastActiveDiceMeta,
  onRenderApp: renderPlayerApp,
  onRenderTurn: renderTurnTab
});
wireInventoryFormEvents(getSelectedCharacter, renderPlayerApp);
wireMobileSessionPrep({ liveClient, onRenderApp: renderPlayerApp });
wirePlayerShellEvents({
  onSelectPicker: () => { showScreen('picker'); renderPicker(selectCharacter); },
  onSwitchTab: switchTab,
  onRenderApp: renderPlayerApp,
  onRenderSpells: c => renderSpellsTab(c, activateSpellInTurnTab),
  onRenderChecks: renderChecksTab,
  onRenderSpotlight: renderSpotlight
});

if ('serviceWorker' in navigator && /^https?:$/i.test(location.protocol)) {
  navigator.serviceWorker.register('./player-sw.js').then(r => r.update().catch(() => {})).catch(() => {});
}

const cached = loadCachedSyncPayload();
if (cached && Array.isArray(cached.characters) && cached.characters.length) pwaState.livePayload = cached;

const params = new URLSearchParams(location.search);
const urlRoom = normalizeRoomCode(params.get('room') || params.get('sala') || '');
const savedChar = params.get('char') || loadSelectedCharId();

if (savedChar && getAllCharacters().some(c => c.id === savedChar)) selectCharacter(savedChar);
else { showScreen('picker'); renderPicker(selectCharacter); }

if (urlRoom) {
  $('#roomCodeInput').value = urlRoom;
  saveLastRoomCode(urlRoom);
  liveClient.connect(urlRoom);
} else {
  const lastRoom = loadLastRoomCode();
  if (lastRoom) $('#roomCodeInput').value = lastRoom;
  updateSyncBadges({ status: 'offline', roomCode: '', error: '' });
}
