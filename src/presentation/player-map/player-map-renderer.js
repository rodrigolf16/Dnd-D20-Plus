import { CAMPAIGN } from '../../data/campaign/index.js';
import { formatMeters, hpClass } from '../../domain/shared/formatters.js';
import { getGridSizePx, metersToPx } from '../../domain/map/map-scale.js';
import { getWeaponRangeSpec } from '../../domain/combat/attack-rules.js';
import { getSpellRangeSpec } from '../../domain/combat/spell-rules.js';
import { getEffectiveSpeed } from '../../domain/combat/condition-rules.js';
import { computeGridDistanceMeters } from '../../domain/map/distance-tactics.js';
import { computeVisionSources, isPointVisibleToPlayers } from '../../domain/map/vision-rules.js';
import { collectRealLightSources, isUmbralInvisible } from '../../domain/map/enemy-vision-rules.js';
import { $ } from '../shared/dom.js';
import { applyBgImageRotation, applyGridOverlayStyle } from '../shared/map-render-utils.js';
import { renderFogOfWar } from './fog-renderer.js';
import { LIGHT_LABELS, renderUpcomingTurns } from './turns-sidebar-renderer.js';
import { renderPlayerActionBar } from './player-action-bar.js';

export function renderPlayerMap(state, camera, onUpdateTurnsVis) {
  if (!state || !state.map) {
    const emptyEl = $('#playerEmptyMsg');
    if (emptyEl) emptyEl.hidden = false;
    return;
  }
  const m = state.map;
  const gs = m.gridSize || 56;
  const light = m.lighting || 'day';

  $('#playerCampaignName').textContent = CAMPAIGN.name || 'Las Grietas de Aethelgard';
  const act = state.combatants.find(c => c.id === state.activeTurnId);
  const actHiddenEnemy = act && act.type === 'enemy' && (!!m.tokens?.[act.id]?.hidden || !!m.tokens?.[act.id]?.staged);
  $('#playerTurnBanner').textContent = act
    ? `Turno actual: ${act.type === 'enemy' ? (actHiddenEnemy ? 'Adversario' : act.name) : act.name}`
    : 'Encuentro en curso';
  $('#playerLightBadge').textContent = LIGHT_LABELS[light] || LIGHT_LABELS.day;
  $('#playerRoundBadge').textContent = `RONDA ${state.round || 1}`;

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

  const previewTargetId = state.livePreview?.actorId === act?.id ? state.livePreview?.targetId : '';

  state.combatants.forEach(c => {
    const tok = m.tokens?.[c.id];
    if (!tok || tok.hidden || tok.staged) return;
    const isEnemy = c.type === 'enemy';
    if (isEnemy && !isPointVisibleToPlayers(tok.x, tok.y, state, sources)) return;

    const px = Math.max(30, Math.round(gs * (c.largeFormActive ? 2 : (Number(tok.size) || 1)) * 0.92));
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
      el.append(uPill);
    }

    const isMarked = state.combatants.some(x => x.markedTargetId === c.id);
    if (isMarked || c.raging || (tok.light && tok.light !== 'none')) {
      const b = document.createElement('span');
      b.className = 'map-token-badge';
      b.textContent = tok.light && tok.light !== 'none' ? '🔥' : c.raging ? '⚡' : '◎';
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
  renderPlayerActionBar(state, act, sources);
  renderFogOfWar(state, sources);
  renderUpcomingTurns(state, sources);
}

function renderPlayerActiveOverlay(state, act, m, sources) {
  const svg = $('#playerRangeSvg');
  if (!svg) return;
  svg.replaceChildren();
  if (!act || act.type === 'enemy') return;
  const tok = m.tokens?.[act.id];
  if (!tok || tok.hidden || tok.staged) return;
  const ns = 'http://www.w3.org/2000/svg';
  const add = (tag, attrs, txt = '') => {
    const el = document.createElementNS(ns, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    if (txt) el.textContent = txt;
    svg.append(el);
  };

  const gs = getGridSizePx(m);
  add('circle', { cx: tok.x, cy: tok.y, r: Math.max(22, gs * (act.largeFormActive ? 2 : (Number(tok.size) || 1)) * 0.56), class: 'active-turn-aura' });

  const remMove = act.turnMovement ?? getEffectiveSpeed(act, state.round || 1);
  if (remMove > 0) {
    const r = metersToPx(remMove, m);
    add('circle', { cx: tok.x, cy: tok.y, r, class: 'move-range-ring' });
    add('text', { x: tok.x, y: tok.y - r + 14, 'text-anchor': 'middle', class: 'move-range-label' }, `⌁ ${formatMeters(remMove)} m mov.`);
  }

  const prev = state.livePreview?.actorId === act.id ? state.livePreview : null;
  if (!prev) return;
  let primaryM = 0; let longM = 0;
  if (prev.weaponName) {
    const w = (act.weapons || []).find(x => x.name.toLowerCase() === prev.weaponName.toLowerCase());
    if (w) { const s = getWeaponRangeSpec(w); primaryM = s.isMelee && !s.isRanged ? s.reach : (s.normalRange || s.reach); longM = s.longRange || 0; }
  } else if (prev.spellName) {
    primaryM = getSpellRangeSpec(prev.spellName).range || 0;
  }
  if (primaryM > 0) add('circle', { cx: tok.x, cy: tok.y, r: metersToPx(primaryM, m), class: 'range-ring-normal' });
  if (longM > primaryM) add('circle', { cx: tok.x, cy: tok.y, r: metersToPx(longM, m), class: 'range-ring-long' });

  const tgt = prev.targetId ? state.combatants.find(x => x.id === prev.targetId) : null;
  const tgtTok = tgt ? m.tokens?.[tgt.id] : null;
  const tgtVisible = tgt && tgtTok && !tgtTok.hidden && !tgtTok.staged && (tgt.type !== 'enemy' || isPointVisibleToPlayers(tgtTok.x, tgtTok.y, state, sources));
  if (tgtVisible) {
    const dM = computeGridDistanceMeters(tok, act, tgtTok, tgt, m);
    add('line', { x1: tok.x, y1: tok.y, x2: tgtTok.x, y2: tgtTok.y, class: 'target-line-ok' });
    if (dM != null) add('text', { x: (tok.x + tgtTok.x) / 2, y: (tok.y + tgtTok.y) / 2 - 8, 'text-anchor': 'middle', class: 'target-dist-label target-line-ok' }, `${formatMeters(dM)} m`);
  }
}
