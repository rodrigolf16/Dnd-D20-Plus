import { CAMPAIGN } from '../../data/campaign/index.js';
import { hpClass } from '../../domain/shared/formatters.js';
import { computeVisionSources, isPointVisibleToPlayers } from '../../domain/map/vision-rules.js';
import { collectRealLightSources, isUmbralInvisible } from '../../domain/map/enemy-vision-rules.js';
import { $ } from '../shared/dom.js';
import { applyBgImageRotation, applyGridOverlayStyle, renderMapStatusLegend } from '../shared/map-render-utils.js';
import { renderFogOfWar } from './fog-renderer.js';
import { LIGHT_SHORT, renderUpcomingTurns } from './turns-sidebar-renderer.js';
import { renderFloatingTurnChip, renderPlayerLiveCallout, renderPlayerSaveBanner } from './player-action-bar.js';
import { renderPlayerActiveOverlay } from './player-range-overlay.js';
import { announceTurnIfChanged, hideTurnAnnouncement } from './turn-banner-controller.js';

export function renderPlayerMap(state, camera, onUpdateTurnsVis) {
  if (!state || !state.map) {
    const emptyEl = $('#playerEmptyMsg');
    if (emptyEl) emptyEl.hidden = false;
    return;
  }
  const m = state.map;
  const prepEl = $('#playerPrepOverlay');
  if (m.shareWithPlayers === false) {
    if (prepEl) prepEl.hidden = false;
    if ($('#playerTurnBanner')) $('#playerTurnBanner').textContent = 'Escena en preparación…';
    $('#playerStage').style.visibility = 'hidden';
    renderPlayerLiveCallout(state, null, []);
    renderPlayerSaveBanner(state, []);
    renderFloatingTurnChip(state, null, '');
    renderMapStatusLegend($('#playerStatusLegend'), null);
    hideTurnAnnouncement();
    onUpdateTurnsVis(false);
    return;
  }
  if (prepEl) prepEl.hidden = true;
  $('#playerStage').style.visibility = '';
  const gs = m.gridSize || 56;
  const light = m.lighting || 'day';

  if ($('#playerCampaignName')) $('#playerCampaignName').textContent = CAMPAIGN.name || 'Las Grietas de Aethelgard';
  const act = state.combatants.find(c => c.id === state.activeTurnId);
  const actHiddenEnemy = act && act.type === 'enemy' && (!!m.tokens?.[act.id]?.hidden || !!m.tokens?.[act.id]?.staged);
  if ($('#playerTurnBanner')) {
    $('#playerTurnBanner').textContent = act
      ? `Turno actual: ${act.type === 'enemy' ? (actHiddenEnemy ? 'Adversario' : act.name) : act.name}`
      : 'Encuentro en curso';
  }

  const bgImg = $('#playerBgImg');
  if (m.bgImage) {
    if (bgImg.getAttribute('src') !== m.bgImage) bgImg.src = m.bgImage;
    applyBgImageRotation(bgImg, m);
    bgImg.hidden = false;
    $('#playerEmptyMsg').hidden = true;
  } else {
    bgImg.hidden = true;
    bgImg.removeAttribute('src');
    bgImg.style.transform = '';
    $('#playerEmptyMsg').hidden = false;
  }

  applyGridOverlayStyle($('#playerGridOverlay'), m);

  onUpdateTurnsVis(false);
  if (!camera.isUserMoved()) camera.fitCamera();
  else camera.applyCamera();

  const sources = computeVisionSources(state);
  const lightSources = collectRealLightSources(state);
  const layer = $('#playerTokensLayer');
  layer.replaceChildren();

  const previewTargetId = state.livePreview?.targetId || '';
  const shownIcons = new Set();

  state.combatants.forEach(c => {
    const tok = m.tokens?.[c.id];
    if (!tok || tok.hidden || tok.staged) return;
    const isEnemy = c.type === 'enemy';
    if (isEnemy && !isPointVisibleToPlayers(tok.x, tok.y, state, sources)) return;

    const px = Math.max(32, Math.round(gs * (c.largeFormActive ? 2 : (Number(tok.size) || 1)) * 0.92));
    const isUmbral = !isEnemy && isUmbralInvisible(c, tok, state, lightSources);
    const el = document.createElement('div');
    el.className = 'map-token player-readonly-token';
    if (isEnemy) el.classList.add('enemy-token');
    if (c.id === state.activeTurnId) el.classList.add('active-token');
    if (previewTargetId && c.id === previewTargetId) el.classList.add('targeted-token');
    if (c.defeated || c.hp <= 0) el.classList.add('defeated-token');
    if (isUmbral) el.classList.add('umbral-invis-token');
    el.style.left = `${tok.x}px`;
    el.style.top = `${tok.y}px`;
    el.style.setProperty('--token-px', `${px}px`);

    const disc = document.createElement('div');
    disc.className = 'map-token-disc';
    if (c.avatar) {
      const img = document.createElement('img');
      img.src = c.avatar; img.alt = c.name;
      img.onerror = () => { img.remove(); disc.textContent = c.name.slice(0, 1).toUpperCase(); };
      disc.append(img);
    } else {
      disc.textContent = c.name.slice(0, 1).toUpperCase();
    }
    el.append(disc);

    // NEVER render enemy HP bars on the Player Map (PCs only!)
    if (!isEnemy) {
      const hpWrap = document.createElement('span');
      hpWrap.className = 'map-token-hp';
      const hpFill = document.createElement('i');
      hpFill.style.width = `${c.maxHp > 0 ? Math.max(0, Math.min(100, (c.hp / c.maxHp) * 100)) : 0}%`;
      const cls = hpClass(c.hp, c.maxHp);
      if (cls) hpFill.className = cls;
      hpWrap.append(hpFill);
      el.append(hpWrap);
    } else if (c.defeated || c.hp <= 0) {
      const down = document.createElement('span');
      down.className = 'map-token-down-pill';
      down.textContent = '☠';
      shownIcons.add('☠');
      el.append(down);
    }

    const label = document.createElement('span');
    label.className = 'map-token-label';
    label.textContent = c.name;
    el.append(label);

    if (isUmbral) {
      const uPill = document.createElement('span');
      uPill.className = 'map-token-umbral-pill';
      uPill.textContent = '👻';
      shownIcons.add('👻');
      el.append(uPill);
    }

    const isMarked = state.combatants.some(x => x.markedTargetId === c.id);
    const hasConc = !isEnemy && Boolean(c.concentration?.spell);
    const hasCond = !isEnemy && Array.isArray(c.conditions) && c.conditions.length > 0;
    if (isMarked || c.raging || (tok.light && tok.light !== 'none') || hasConc || hasCond) {
      const ico = tok.light && tok.light !== 'none'
        ? '🔥'
        : c.raging ? '⚡' : isMarked ? '◎' : hasConc ? '✧' : '!';
      const b = document.createElement('span');
      b.className = 'map-token-badge';
      b.textContent = ico;
      shownIcons.add(ico);
      el.append(b);
    }
    layer.append(el);
  });

  (m.markers || []).forEach(mk => {
    if (mk.dmOnly) return;
    const isLightMarker = mk.icon === '🔥' || /antorcha|fuego|fogata|luz|linterna/i.test(mk.label || '');
    if (!isLightMarker && !isPointVisibleToPlayers(mk.x, mk.y, state, sources)) return;
    const el = document.createElement('div');
    el.className = 'map-marker-pin player-readonly-token';
    el.style.left = `${mk.x}px`; el.style.top = `${mk.y}px`;
    el.style.setProperty('--pin-color', mk.color || '#d3b878');
    el.innerHTML = '<div class="map-marker-head"><span></span></div><span class="map-marker-label"></span>';
    el.querySelector('.map-marker-head span').textContent = mk.icon || '📍';
    el.querySelector('.map-marker-label').textContent = mk.label || 'Pin';
    layer.append(el);
  });

  renderPlayerActiveOverlay(state, act, m, sources);
  renderPlayerLiveCallout(state, act, sources);
  renderPlayerSaveBanner(state, sources);
  renderFogOfWar(state, sources);
  renderUpcomingTurns(state, sources);
  renderFloatingTurnChip(state, act, LIGHT_SHORT[light] || LIGHT_SHORT.day);
  renderMapStatusLegend($('#playerStatusLegend'), shownIcons);
  announceTurnIfChanged(state, act, sources);
}
