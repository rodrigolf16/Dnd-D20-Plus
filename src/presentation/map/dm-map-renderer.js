import { hpClass } from '../../domain/shared/formatters.js';
import { getMapWidthMeters, getMetersPerSquare } from '../../domain/map/map-scale.js';
import { computeVisionSources, isPointVisibleToPlayers } from '../../domain/map/vision-rules.js';
import {
  collectRealLightSources,
  computeEnemyVisionSources,
  summarizeBattleSight
} from '../../domain/map/enemy-vision-rules.js';
import { getEffectiveAc } from '../../domain/combat/condition-rules.js';
import { getState, uiState } from '../../application/store/encounter-store.js';
import { ensureTokenPositions } from '../../application/use-cases/map-actions.js';
import { $ } from '../shared/dom.js';
import { applyGridOverlayStyle, renderMapStatusLegend } from '../shared/map-render-utils.js';
import { attachMarkerDrag, attachTokenDrag } from './dm-map-drag.js';
import { renderDmManualFogCanvas, renderDmVisionRingsSvg, renderDmWallsSvg } from './dm-map-overlays.js';
import { renderReserveTray } from './dm-map-reserve-renderer.js';
import { renderMapMarkersList, renderMapRoster } from './dm-map-roster-renderer.js';
import { applyStageTransform, syncBgTransformVisual } from './dm-map-viewport.js';
import { isMapTargetingActive, renderDmRangeOverlaySvg } from './dm-map-range-overlay.js';
import { renderMapCombatHud } from './dm-map-combat-bar.js';
import { renderMapActionDock } from './dm-map-action-dock.js';
import { syncMapPrepUi } from './dm-map-prep-controller.js';
import { renderMapTurnsPanel } from './dm-map-turns-panel.js';

function syncToolbarControls(m) {
  $('#mapGridToggle').checked = !!m.showGrid;
  if ($('#mapGridColor')) $('#mapGridColor').value = m.gridColor || '#d2e2ae';
  const opPct = Math.round((Number.isFinite(Number(m.gridOpacity)) ? Number(m.gridOpacity) : 0.28) * 100);
  const opEl = $('#mapGridOpacity');
  if (opEl && document.activeElement !== opEl) opEl.value = String(opPct);
  if ($('#mapGridOpacityVal')) $('#mapGridOpacityVal').textContent = `${opPct}%`;
  const shareOn = m.shareWithPlayers !== false;
  if ($('#mapSharePlayersToggle')) $('#mapSharePlayersToggle').checked = shareOn;
  $('#dmSharePill')?.classList.toggle('is-live', shareOn);
  $('#dmSharePill')?.classList.toggle('is-prep', !shareOn);
  if ($('#mapSharePlayersLabel')) $('#mapSharePlayersLabel').textContent = shareOn ? '👁 TV: En vivo' : '🔒 TV: Pausa';
  $('#mapSnapToggle').checked = !!m.snap;
  $('#mapTrackMoveToggle').checked = !!m.trackMove;
  $('#mapGridSize').value = String(Math.round(m.gridSize || 56));
  const mpsSel = $('#mapMetersPerSqSelect');
  const mps = String(getMetersPerSquare(m));
  if (mpsSel && [...mpsSel.options].some(o => o.value === mps)) mpsSel.value = mps;
  const widthInp = $('#mapWidthMetersInput');
  if (widthInp && document.activeElement !== widthInp) widthInp.value = String(Math.round(getMapWidthMeters(m)));
  $('#mapLightingSelect').value = m.lighting || 'day';
  $('#mapFogToggle').checked = m.fogEnabled !== false;
  $('#mapFogMemoryToggle').checked = m.fogMemory !== false;
  const dungeonOn = !!m.dmDungeonVision;
  if ($('#mapDmDungeonToggle')) $('#mapDmDungeonToggle').checked = dungeonOn;
  const dBtn = $('#mapDungeonVisionBtn');
  if (dBtn) { dBtn.classList.toggle('tool-active', dungeonOn); dBtn.setAttribute('aria-pressed', String(dungeonOn)); }
  const limBtn = $('#mapLimitMoveBtn');
  if (limBtn) { limBtn.classList.toggle('tool-active', !!m.limitMovement); limBtn.setAttribute('aria-pressed', String(!!m.limitMovement)); }
  $('#mapShowVisionRingsToggle').checked = m.showVisionRings !== false;
  if ($('#mapShowEnemyVisionToggle')) $('#mapShowEnemyVisionToggle').checked = m.showEnemyVisionRings !== false;
  if (!m.bgImage && uiState.mapTool === 'edit-bg') uiState.mapTool = 'pan';

  const tool = uiState.mapTool;
  $('#mapEditBgBtn')?.classList.toggle('tool-active', tool === 'edit-bg');
  if ($('#mapBgEditBar')) $('#mapBgEditBar').hidden = tool !== 'edit-bg';
  $('#mapMeasureBtn').classList.toggle('tool-active', tool === 'measure');
  $('#mapWallFreehandBtn')?.classList.toggle('tool-active', tool === 'wall-freehand');
  $('#mapWallDrawBtn')?.classList.toggle('tool-active', tool === 'wall');
  $('#mapWallCurveBtn')?.classList.toggle('tool-active', tool === 'wall-curve');
  $('#mapWallEraseBtn')?.classList.toggle('tool-active', tool === 'wall-erase');
  $('#mapFogCoverBtn')?.classList.toggle('tool-active', tool === 'fog-cover');
  $('#mapFogRevealBtn')?.classList.toggle('tool-active', tool === 'fog-reveal');
  const vpEl = $('#mapViewport');
  vpEl.classList.toggle('measuring', tool !== 'pan' && tool !== 'edit-bg');
  vpEl.dataset.tool = tool;
}

export function renderMapView() {
  ensureTokenPositions();
  const state = getState();
  const m = state.map;

  syncToolbarControls(m);

  const bgBox = $('#mapBgBox'); const bgImg = $('#mapBgImg');
  if (m.bgImage) {
    if (bgImg.getAttribute('src') !== m.bgImage) bgImg.src = m.bgImage;
    if (bgBox) bgBox.hidden = false;
    syncBgTransformVisual();
    $('#mapEmptyHint').hidden = true;
  } else {
    if (bgBox) bgBox.hidden = true;
    bgImg.removeAttribute('src');
    $('#mapEmptyHint').hidden = false;
  }

  applyGridOverlayStyle($('#mapGridOverlay'), m);
  applyStageTransform();
  renderDmWallsSvg(m);

  const visionSources = computeVisionSources(state);
  const lightSources = collectRealLightSources(state);
  const enemySources = computeEnemyVisionSources(state);
  const sightSummary = summarizeBattleSight(state, enemySources, lightSources);
  renderDmManualFogCanvas(m, visionSources);
  renderDmVisionRingsSvg(m, visionSources, enemySources, state);
  renderDmRangeOverlaySvg();
  syncMapPrepUi();

  const layer = $('#mapTokensLayer');
  layer.replaceChildren();
  const targeting = isMapTargetingActive();
  const shownIcons = new Set();

  state.combatants.forEach(c => {
    const tok = m.tokens[c.id];
    if (!tok || tok.staged) return;
    const sizeSq = c.largeFormActive ? 2 : (Number(tok.size) || 1);
    const px = Math.max(30, Math.round(m.gridSize * sizeSq * 0.92));
    const hiddenInDark = c.type === 'enemy' && (tok.hidden || !isPointVisibleToPlayers(tok.x, tok.y, state, visionSources));
    const pcInfo = c.type !== 'enemy' ? sightSummary.pcSight[c.id] : null;
    const isUmbral = !!pcInfo?.isUmbralInvis;

    const el = document.createElement('div');
    el.className = 'map-token';
    el.classList.toggle('enemy-token', c.type === 'enemy');
    el.classList.toggle('active-token', c.id === state.activeTurnId);
    el.classList.toggle('inspected-token', c.id === state.viewedId && c.id !== state.activeTurnId);
    el.classList.toggle('targeted-token', targeting && c.id === uiState.mapCombat.targetId);
    el.classList.toggle('defeated-token', !!(c.defeated || c.hp <= 0));
    el.classList.toggle('in-darkness-dm', !!(tok.hidden || hiddenInDark));
    el.classList.toggle('umbral-invis-token', isUmbral);
    if (tok.hidden) el.style.opacity = '0.5';
    el.dataset.tokenId = c.id;
    el.style.left = `${tok.x}px`; el.style.top = `${tok.y}px`; el.style.setProperty('--token-px', `${px}px`);
    el.title = `${c.name} · PG ${c.hp}/${c.maxHp}${c.tempHp ? ` (+${c.tempHp}T)` : ''} · CA ${getEffectiveAc(c)}`;

    const disc = document.createElement('div');
    disc.className = 'map-token-disc';
    if (c.avatar) {
      const img = document.createElement('img');
      img.src = c.avatar;
      img.alt = c.name;
      img.onerror = () => { img.remove(); disc.textContent = c.name.slice(0, 1).toUpperCase(); };
      disc.append(img);
    } else {
      disc.textContent = c.name.slice(0, 1).toUpperCase();
    }

    const hpWrap = document.createElement('span'); hpWrap.className = 'map-token-hp';
    const hpFill = document.createElement('i');
    hpFill.style.width = `${c.maxHp > 0 ? Math.max(0, Math.min(100, (c.hp / c.maxHp) * 100)) : 0}%`;
    const cls = hpClass(c.hp, c.maxHp);
    if (cls) hpFill.className = cls;
    hpWrap.append(hpFill);
    const label = document.createElement('span'); label.className = 'map-token-label'; label.textContent = c.name;
    el.append(disc, hpWrap, label);

    if (tok.hidden || hiddenInDark) {
      const ico = tok.hidden ? '◌' : '🌑';
      const darkPill = document.createElement('span');
      darkPill.className = 'map-token-dark-pill'; darkPill.textContent = ico;
      shownIcons.add(ico); el.append(darkPill);
    } else if (isUmbral) {
      const umbralPill = document.createElement('span');
      umbralPill.className = 'map-token-umbral-pill'; umbralPill.textContent = '👻';
      shownIcons.add('👻'); el.append(umbralPill);
    }

    const isMarked = state.combatants.some(x => x.markedTargetId === c.id);
    const hasConc = Boolean(c.concentration?.spell);
    const hasCond = Array.isArray(c.conditions) && c.conditions.length > 0;
    if (isMarked || c.raging || (tok.light && tok.light !== 'none') || hasConc || hasCond) {
      const ico = tok.light && tok.light !== 'none' ? '🔥' : c.raging ? '⚡' : isMarked ? '◎' : hasConc ? '✧' : '!';
      const b = document.createElement('span');
      b.className = 'map-token-badge'; b.textContent = ico;
      shownIcons.add(ico); el.append(b);
    }

    attachTokenDrag(el, c, tok);
    layer.append(el);
  });

  renderMapStatusLegend($('#dmStatusLegend'), shownIcons);

  m.markers.forEach(mk => {
    const el = document.createElement('div');
    el.className = `map-marker-pin${mk.dmOnly ? ' dm-only-pin' : ''}`;
    el.dataset.markerId = mk.id;
    el.style.left = `${mk.x}px`; el.style.top = `${mk.y}px`;
    el.style.setProperty('--pin-color', mk.color || '#d3b878');
    el.innerHTML = '<div class="map-marker-head"><span></span></div><span class="map-marker-label"></span>';
    el.querySelector('.map-marker-head span').textContent = mk.icon || '📍';
    el.querySelector('.map-marker-label').textContent = `${mk.dmOnly ? '🔒 ' : ''}${mk.label || 'Pin'}`;
    attachMarkerDrag(el, mk);
    layer.append(el);
  });

  renderMapCombatHud();
  renderMapActionDock();
  renderMapTurnsPanel(visionSources, sightSummary);
  renderReserveTray();
  renderMapRoster(visionSources, sightSummary);
  renderMapMarkersList();
}
