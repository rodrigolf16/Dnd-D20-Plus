import { CAMPAIGN } from '../../data/campaign/index.js';
import {
  activeTurnCombatant,
  getState,
  isViewingActiveTurn,
  uiState,
  viewed
} from '../../application/store/encounter-store.js';
import { $ } from '../shared/dom.js';

export function renderTopAndSidebar() {
  const state = getState();
  const titleEl = $('#campaignTitle');
  const sideNameEl = $('#campaignSidebarName');
  const statusEl = $('#encounterStatusLabel');
  const finishBtn = $('#finishBtn');
  const roundEl = $('#roundLabel');
  const eyebrowRoundEl = $('#eyebrowRound');

  if (titleEl) titleEl.textContent = CAMPAIGN.name;
  if (sideNameEl) sideNameEl.textContent = CAMPAIGN.name;
  if (statusEl) statusEl.textContent = state.paused ? 'ENCUENTRO EN PAUSA' : 'ENCUENTRO EN CURSO';
  $('#liveDot')?.classList.toggle('paused', !!state.paused);
  $('#headingLiveDot')?.classList.toggle('paused', !!state.paused);
  if (finishBtn) {
    finishBtn.innerHTML = state.paused
      ? '<span aria-hidden="true">▶</span> <span class="nav-text">Reanudar encuentro</span>'
      : '<span aria-hidden="true">Ⅱ</span> <span class="nav-text">Pausar encuentro</span>';
  }
  if (roundEl) roundEl.textContent = `RONDA ${state.round}`;
  if (eyebrowRoundEl) eyebrowRoundEl.textContent = `RONDA ${state.round}`;
  const turnsRoundEl = $('#encTurnsRoundBadge');
  if (turnsRoundEl) turnsRoundEl.textContent = `R${state.round}`;
  const detachedTurnEl = $('#detachedTurnPill');
  if (detachedTurnEl) {
    const active = activeTurnCombatant();
    detachedTurnEl.textContent = `R${state.round} · ${active?.name || 'Listo'}`;
  }
  const combatAssist = Boolean(state.map?.combatAssistMode);
  document.body.classList.toggle('basic-map-mode', !combatAssist);
  const assistChk = $('#combatAssistToggle');
  if (assistChk) assistChk.checked = combatAssist;

  $('#swapInitiativeBtn')?.classList.toggle('active-swap', uiState.swapMode);
  $('#encSwapInitBtn')?.classList.toggle('tool-active', uiState.swapMode);
  const swapBanner = $('#swapBanner');
  if (swapBanner) swapBanner.hidden = !uiState.swapMode;
}

export function renderInspectBanner() {
  const banner = $('#inspectBanner');
  if (!banner) return;
  const viewingActive = isViewingActiveTurn();
  banner.hidden = viewingActive;
  if (!viewingActive) {
    const detail = $('#inspectBannerDetail');
    if (detail) {
      detail.textContent = `Estás viendo a ${viewed().name}, pero el turno actual es de ${activeTurnCombatant().name}. Podés registrar su Reacción o ajustar PG sin alterar el orden.`;
    }
  }
}
