import { formatMeters } from '../../domain/shared/formatters.js';
import { computeGridDistanceMeters } from '../../domain/map/distance-tactics.js';
import { isBlockedByWalls } from '../../domain/map/map-walls.js';
import { broadcastStateNow, broadcastStateThrottled, byId, emitToast, getState } from '../../application/store/encounter-store.js';
import { $ } from '../shared/dom.js';
import { openPinInteractionMenu } from './dm-map-pin-interact.js';
import { calcGridDistanceMeters, clientToStageCoords } from './dm-map-viewport.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
let pendingActorId = null;
let pickCleanup = null;
let arrowLayer = null;

function ensureArrowOverlay() {
  const stage = $('#mapStage');
  if (!stage) return null;
  if (arrowLayer && arrowLayer.svg.isConnected) return arrowLayer;

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.id = 'mapPickArrowSvg';
  svg.setAttribute('class', 'map-pick-arrow-svg');
  svg.hidden = true;

  const line = document.createElementNS(SVG_NS, 'line');
  line.setAttribute('class', 'map-pick-arrow-line');
  const head = document.createElementNS(SVG_NS, 'polygon');
  head.setAttribute('class', 'map-pick-arrow-head');
  const origin = document.createElementNS(SVG_NS, 'circle');
  origin.setAttribute('class', 'map-pick-arrow-origin');
  origin.setAttribute('r', '5');
  svg.append(line, head, origin);

  const label = document.createElement('div');
  label.id = 'mapPickArrowLabel';
  label.className = 'map-pick-arrow-label';
  label.hidden = true;

  stage.append(svg, label);
  arrowLayer = { svg, line, head, origin, label };
  return arrowLayer;
}

function hideArrowOverlay() {
  if (!arrowLayer) return;
  arrowLayer.svg.hidden = true;
  arrowLayer.label.hidden = true;
}

function updatePickArrow(actor, clientX, clientY, targetEl) {
  const layer = ensureArrowOverlay();
  const state = getState();
  const m = state.map;
  const aTok = m?.tokens?.[actor?.id];
  if (!layer || !m || !aTok || aTok.staged) return;

  const hoveredId = targetEl?.dataset?.tokenId;
  const hoveredTarget = hoveredId && hoveredId !== actor.id ? byId(hoveredId) : null;
  const tTok = hoveredTarget ? m.tokens?.[hoveredTarget.id] : null;
  const rawPt = clientToStageCoords(clientX, clientY);
  const x1 = aTok.x;
  const y1 = aTok.y;
  const x2 = tTok && !tTok.staged ? tTok.x : rawPt.x;
  const y2 = tTok && !tTok.staged ? tTok.y : rawPt.y;

  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const blocked = len > 4 && isBlockedByWalls(x1, y1, x2, y2, m.walls || []);
  const tone = blocked ? 'blocked' : !hoveredTarget ? 'neutral' : hoveredTarget.type === actor.type ? 'ally' : 'enemy';

  layer.svg.setAttribute('viewBox', `0 0 ${m.width} ${m.height}`);
  layer.svg.style.width = `${m.width}px`;
  layer.svg.style.height = `${m.height}px`;
  layer.svg.dataset.tone = tone;
  layer.svg.hidden = false;

  const inv = 1 / Math.max(0.25, m.zoom || 1);
  const headLen = 15 * inv;
  const headHalfW = 7 * inv;
  const ux = len > 1 ? dx / len : 1;
  const uy = len > 1 ? dy / len : 0;
  const tipOffset = hoveredTarget ? Math.min(len * 0.45, Math.max(18, (m.gridSize || 56) * 0.42)) : 2 * inv;
  const tx = len > tipOffset + 6 * inv ? x2 - ux * tipOffset : x2;
  const ty = len > tipOffset + 6 * inv ? y2 - uy * tipOffset : y2;
  const bx = tx - ux * headLen;
  const by = ty - uy * headLen;

  layer.origin.setAttribute('cx', x1);
  layer.origin.setAttribute('cy', y1);
  layer.origin.setAttribute('r', String(5 * inv));
  layer.line.setAttribute('x1', x1);
  layer.line.setAttribute('y1', y1);
  layer.line.setAttribute('x2', len > headLen ? bx : tx);
  layer.line.setAttribute('y2', len > headLen ? by : ty);
  layer.line.style.strokeWidth = `${3.5 * inv}px`;
  layer.line.style.strokeDasharray = blocked ? `${5 * inv} ${6 * inv}` : `${10 * inv} ${7 * inv}`;

  if (len >= 12 * inv) {
    const px = -uy * headHalfW;
    const py = ux * headHalfW;
    layer.head.setAttribute('points', `${tx},${ty} ${bx + px},${by + py} ${bx - px},${by - py}`);
    layer.head.style.display = '';
  } else {
    layer.head.style.display = 'none';
  }

  const distM = hoveredTarget && tTok
    ? computeGridDistanceMeters(aTok, actor, tTok, hoveredTarget, m)
    : calcGridDistanceMeters(x1, y1, x2, y2).meters;
  const lbl = layer.label;
  lbl.dataset.tone = tone;
  lbl.hidden = false;
  lbl.style.left = `${(x1 + tx) / 2}px`;
  lbl.style.top = `${(y1 + ty) / 2}px`;
  lbl.style.transform = `translate(-50%, -135%) scale(${inv})`;
  const wallTag = blocked ? ' · 🧱' : '';
  const nameTag = hoveredTarget ? ` · ${hoveredTarget.name}` : '';
  lbl.textContent = `${formatMeters(distM ?? 0)} m${nameTag}${wallTag}`;

  state.livePreview = {
    actorId: actor.id,
    actorName: actor.name,
    targetId: hoveredTarget?.id || '',
    targetName: hoveredTarget?.name || '',
    toX: Math.round(x2),
    toY: Math.round(y2),
    tone,
    title: 'Apuntando',
    kind: 'aim',
    source: 'dm'
  };
  broadcastStateThrottled();
}

export function isPinInteractionPickActive() {
  return Boolean(pendingActorId);
}

export function cancelPinInteractionPick(keepPreview = false) {
  pendingActorId = null;
  hideArrowOverlay();
  $('#mapViewport')?.classList.remove('pin-pick-mode');
  $('#mapTokensLayer')?.querySelectorAll('.is-pick-actor').forEach(el => el.classList.remove('is-pick-actor'));
  const badge = $('#mapDragDistance');
  if (badge) badge.hidden = true;
  if (pickCleanup) { pickCleanup(); pickCleanup = null; }
  const state = getState();
  if (!keepPreview && state?.livePreview?.kind === 'aim') {
    state.livePreview = null;
    broadcastStateNow();
  }
}

export function startPinInteractionPick(actor) {
  if (!actor) return;
  cancelPinInteractionPick();
  pendingActorId = actor.id;
  const vp = $('#mapViewport');
  vp?.classList.add('pin-pick-mode');
  $('#mapTokensLayer')
    ?.querySelector(`.map-token[data-token-id="${CSS.escape(actor.id)}"]`)
    ?.classList.add('is-pick-actor');
  const badge = $('#mapDragDistance');
  if (badge) {
    badge.hidden = false;
    badge.textContent = `🎯 ${actor.name}: hacé clic en el pin objetivo (Esc para cancelar)`;
  }
  const onMove = e => updatePickArrow(actor, e.clientX, e.clientY, e.target.closest('.map-token[data-token-id]'));
  const onBgClick = e => {
    if (!e.target.closest('.map-token[data-token-id]')) cancelPinInteractionPick();
  };
  vp?.addEventListener('pointermove', onMove);
  vp?.addEventListener('pointerdown', onBgClick);
  pickCleanup = () => {
    vp?.removeEventListener('pointermove', onMove);
    vp?.removeEventListener('pointerdown', onBgClick);
  };
}

export function handlePinPickTargetClick(target, clientX, clientY) {
  const actor = pendingActorId ? byId(pendingActorId) : null;
  cancelPinInteractionPick(Boolean(actor && target && actor.id !== target.id));
  if (!actor || !target || actor.id === target.id) {
    emitToast('Selección de objetivo cancelada');
    return;
  }
  const state = getState();
  state.livePreview = {
    actorId: actor.id,
    actorName: actor.name,
    targetId: target.id,
    targetName: target.name,
    tone: target.type === actor.type ? 'ally' : 'enemy',
    title: 'Objetivo',
    kind: 'aim',
    source: 'dm'
  };
  broadcastStateNow();
  openPinInteractionMenu(actor, target, { clientX, clientY });
}
