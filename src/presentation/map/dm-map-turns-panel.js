import { hpClass, signed } from '../../domain/shared/formatters.js';
import { getPerception } from '../../domain/combat/combatant-stats.js';
import { getEffectiveAc } from '../../domain/combat/condition-rules.js';
import { isPointVisibleToPlayers } from '../../domain/map/vision-rules.js';
import { byId, getState, notify, uiState } from '../../application/store/encounter-store.js';
import { inspectCombatant, nextTurn, restoreTurnResources, swapInitiativePositions } from '../../application/use-cases/turn-flow.js';
import { $ } from '../shared/dom.js';
import { clearMapTargeting } from './dm-map-combat-bar.js';
import { centerMapOnPoint } from './dm-map-viewport.js';

function handleTurnCardClick(id) {
  if (uiState.swapMode) {
    if (!uiState.swapFirstId) {
      uiState.swapFirstId = id;
      const b = $('#swapBannerText');
      if (b) b.textContent = `Seleccionado: ${byId(id)?.name || ''}. Hacé clic en el segundo combatiente para intercambiar.`;
      notify('headerAndInit');
      return;
    }
    if (uiState.swapFirstId === id) {
      uiState.swapFirstId = null;
      notify('headerAndInit');
      return;
    }
    swapInitiativePositions(uiState.swapFirstId, id);
    return;
  }
  const tok = getState().map.tokens?.[id];
  if (tok && !tok.staged) centerMapOnPoint(tok.x, tok.y);
  inspectCombatant(id);
}

function buildStatusLine(c, tok, hiddenInDark, pcInfo) {
  const fx = [];
  if (c.defeated || c.hp <= 0) fx.push('☠ Caído');
  if (c.type === 'enemy') {
    if (tok?.staged) fx.push('📦 Reserva');
    else if (tok?.hidden) fx.push('◌ Oculto DM');
    else if (hiddenInDark) fx.push('🌑 Oscuridad');
  } else if (pcInfo?.isUmbralInvis) {
    fx.push('👻 Invisible');
  }
  if (c.raging) fx.push('🔥 Furia');
  if (c.concentration?.spell) fx.push(`◎ ${c.concentration.spell}`);
  if (c.largeFormActive) fx.push('⬆ Grande');
  if (c.wildShaped) fx.push('🐺 F. salvaje');
  if (c.exhaustion > 0) fx.push(`Cans.${c.exhaustion}`);
  (c.conditions || []).slice(0, 3).forEach(cond => fx.push(cond));
  return fx;
}

export function initMapTurnsPanelEvents() {
  $('#mapNextTurnBtn')?.addEventListener('click', () => {
    clearMapTargeting();
    nextTurn();
  });
  $('#mapRestoreTurnBtn')?.addEventListener('click', () => restoreTurnResources());
  $('#mapAddCombatantBtn')?.addEventListener('click', () => $('#addCombatant')?.click());
  $('#mapEditInitBtn')?.addEventListener('click', () => $('#editInitiativeBtn')?.click());
  $('#mapSwapInitBtn')?.addEventListener('click', () => $('#swapInitiativeBtn')?.click());
}

export function renderMapTurnsPanel(visionSources = [], sightSummary = null) {
  const list = $('#mapTurnsList');
  if (!list) return;
  const state = getState();
  const m = state.map;

  const rBadge = $('#mapTurnsRoundBadge');
  if (rBadge) rBadge.textContent = `R${state.round || 1}`;
  $('#mapSwapInitBtn')?.classList.toggle('tool-active', !!uiState.swapMode);

  list.replaceChildren();
  state.combatants.forEach(c => {
    const tok = m.tokens?.[c.id];
    const isActive = c.id === state.activeTurnId;
    const isInspected = c.id === state.viewedId && !isActive;
    const isDown = !!(c.defeated || c.hp <= 0);
    const hiddenInDark = c.type === 'enemy' && (!tok || tok.hidden || tok.staged || !isPointVisibleToPlayers(tok.x, tok.y, state, visionSources));

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dm-turn-card';
    if (isActive) btn.classList.add('is-active');
    if (isInspected) btn.classList.add('is-inspected');
    if (isDown) btn.classList.add('is-down');
    if (uiState.swapMode && uiState.swapFirstId === c.id) btn.classList.add('is-swap');
    btn.dataset.turnId = c.id;
    btn.setAttribute('aria-current', isActive ? 'true' : 'false');

    const init = document.createElement('span');
    init.className = 'dm-turn-init';
    init.textContent = c.initiativeRoll == null ? signed(c.initiative || 0) : String(c.initiativeRoll);
    init.title = c.initiativeRoll == null ? 'Bonificador de iniciativa' : 'Iniciativa física';

    const body = document.createElement('span');
    body.className = 'dm-turn-body';

    const top = document.createElement('span');
    top.className = 'dm-turn-top';
    const nameEl = document.createElement('b');
    nameEl.textContent = `${isActive ? '▶ ' : isInspected ? '👁 ' : ''}${c.name}`;
    const acEl = document.createElement('span');
    acEl.className = 'dm-turn-ac';
    acEl.textContent = `CA ${getEffectiveAc(c)}`;
    top.append(nameEl, acEl);

    const hpRow = document.createElement('span');
    hpRow.className = 'dm-turn-hp-row';
    const track = document.createElement('span');
    track.className = 'dm-turn-hp-track';
    const fill = document.createElement('i');
    const pct = c.maxHp > 0 ? Math.max(0, Math.min(100, (c.hp / c.maxHp) * 100)) : 0;
    fill.style.width = `${pct}%`;
    const cls = hpClass(c.hp, c.maxHp);
    if (cls) fill.className = cls;
    track.append(fill);
    const hpTxt = document.createElement('span');
    hpTxt.textContent = `${c.hp}/${c.maxHp}${c.tempHp ? `+${c.tempHp}` : ''}`;
    hpRow.append(track, hpTxt);

    const bottomRow = document.createElement('span');
    bottomRow.className = 'dm-turn-bottom';
    const fxList = buildStatusLine(c, tok, hiddenInDark, sightSummary?.pcSight?.[c.id]);
    const fxEl = document.createElement('span');
    fxEl.className = `dm-turn-fx${fxList.length ? '' : ' clean'}`;
    fxEl.textContent = fxList.length ? fxList.join(' · ') : (c.type === 'enemy' ? '👁 Visible' : '✓ Normal');
    const ppVal = 10 + (getPerception(c) || 0);
    const ppEl = document.createElement('span');
    ppEl.className = 'dm-turn-pp';
    ppEl.textContent = `PP ${ppVal}`;
    ppEl.title = `Percepción pasiva: ${ppVal}`;
    bottomRow.append(fxEl, ppEl);

    body.append(top, hpRow, bottomRow);
    btn.append(init, body);
    btn.addEventListener('click', () => handleTurnCardClick(c.id));
    list.append(btn);
  });
}
