import { formatMeters } from '../../domain/shared/formatters.js';
import { hasMellarAccess } from '../../domain/combat/combatant-features.js';
import { $ } from '../shared/dom.js';
import { isLiveConnected, pwaState } from './pwa-state.js';
import { buildTurnMoveCatalog } from './turn-move-builder.js';
import { renderWeaponSwapList } from './inventory-tab-renderer.js';
import { isSectionAllowedByFilter, renderTurnTypeFilters } from './turn-filters-renderer.js';

function createMoveChoiceButton(move, onPick) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `move-choice-card${move.available ? '' : ' spent'}${move.rangeBadge ? ` range-${move.rangeBadge}` : ''}`;
  btn.innerHTML = `<span class="move-choice-ico" aria-hidden="true"></span><div class="move-choice-body"><b></b><small></small></div><span class="move-preview"></span>`;
  btn.querySelector('.move-choice-ico').textContent = move.icon || '✦';
  btn.querySelector('b').textContent = move.title;
  btn.querySelector('small').textContent = move.desc;
  btn.querySelector('.move-preview').textContent = move.preview || move.costLabel;
  btn.addEventListener('click', () => onPick(move));
  return btn;
}

function renderChoiceSection(wrapSel, rootSel, items, showSpent, onPick) {
  const wrap = $(wrapSel);
  const root = $(rootSel);
  if (!wrap || !root) return 0;
  root.replaceChildren();
  const visible = showSpent ? items : items.filter(x => x.available);
  const spentCount = items.filter(x => !x.available).length;
  wrap.hidden = visible.length === 0;
  visible.forEach(item => root.append(createMoveChoiceButton(item, onPick)));
  return spentCount;
}

function buildNextTurnPreviewResources(c, res) {
  return {
    ...res, action: true, bonus: true, movement: true, movementMeters: Number(c.speed) || 9,
    attacksRemaining: res.maxAttacks || 1, attackSequenceOpen: false,
    baseAttackMade: false, lightAttackMade: false, nickUsed: false, offhandUsed: false, spellSlotSpent: false
  };
}

function renderWaitingTurnMode(c, payload) {
  const card = $('#waitingTurnCard');
  const live = isLiveConnected();
  if (!card || !live || !payload?.activeTurnId || payload.activeTurnId === c.id) {
    if (card) card.hidden = true;
    return false;
  }
  card.hidden = false;
  const order = (payload.initiativeOrder || []).filter(x => !x.defeated);
  const activeIdx = order.findIndex(x => x.active);
  const myIdx = order.findIndex(x => x.id === c.id);
  const turnsAway = (activeIdx >= 0 && myIdx >= 0) ? ((myIdx - activeIdx + order.length) % order.length) : null;

  $('#waitingRoundBadge').textContent = `R${payload.round || 1}`;
  $('#waitingQueueBadge').textContent = turnsAway === 1 ? '¡Seguís vos!' : turnsAway ? `En ${turnsAway} turnos` : 'Espera';
  $('#waitingTurnTitle').textContent = `Actúa: ${payload.activeTurnName || 'otro'}`;

  const qStrip = $('#waitingQueueStrip');
  qStrip.replaceChildren();
  for (let i = 0; i < Math.min(5, order.length); i += 1) {
    const entry = order[(Math.max(0, activeIdx) + i) % order.length];
    const chip = document.createElement('span');
    chip.className = `queue-chip${entry.active ? ' now' : entry.id === c.id ? ' me' : ''}`;
    chip.textContent = entry.id === c.id ? `★ ${entry.name}` : entry.name;
    qStrip.append(chip);
  }
  return true;
}

function renderMobileTargetsStrip(c, onRerender) {
  const strip = $('#mobileTargetsStrip');
  if (!strip) return null;
  const targets = Array.isArray(c.visibleTargets) ? c.visibleTargets : [];
  strip.replaceChildren();
  if (!targets.length) { strip.hidden = true; return null; }

  strip.hidden = false;
  const selected = targets.find(t => t.id === pwaState.selectedTargetId) || targets[0];
  pwaState.selectedTargetId = selected?.id || '';

  targets.forEach(t => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `mob-target-chip${t.id === selected?.id ? ' active' : ''}`;
    const dist = t.distanceM != null ? `${formatMeters(t.distanceM, true)} m` : 'mapa';
    b.textContent = `🎯 ${t.name} · ${dist}${t.lineBlocked ? ' 🧱' : ''}`;
    b.addEventListener('click', () => {
      pwaState.selectedTargetId = t.id;
      if (isLiveConnected()) {
        pwaState.liveClient.sendPlayerPreview({
          characterId: c.id, characterName: c.name, targetId: t.id, targetName: t.name,
          weaponName: pwaState.selectedMove?.weaponName || '', spellName: pwaState.selectedMove?.spellName || '',
          title: pwaState.selectedMove?.title || '', kind: pwaState.selectedMove?.kind || 'target'
        });
      }
      onRerender();
    });
    strip.append(b);
  });
  return selected;
}

export function renderTurnChooser(c, res, onPickMove, onRerenderApp) {
  const payload = pwaState.livePayload;
  const isWaiting = renderWaitingTurnMode(c, payload);
  const effectiveRes = isWaiting ? buildNextTurnPreviewResources(c, res) : res;
  const selectedTarget = renderMobileTargetsStrip(c, () => renderTurnChooser(c, res, onPickMove, onRerenderApp));
  const hasMellar = hasMellarAccess(c);
  const canAttack = effectiveRes.action || (effectiveRes.attackSequenceOpen && effectiveRes.attacksRemaining > 0);
  const allMainSpent = !isWaiting && !(canAttack || (hasMellar && effectiveRes.baseAttackMade && !effectiveRes.nickUsed) || effectiveRes.bonus || effectiveRes.movement);

  $('#attackBlockHint').textContent = isWaiting
    ? 'Próximo turno'
    : (effectiveRes.maxAttacks > 1 ? `${effectiveRes.attacksRemaining}/${effectiveRes.maxAttacks}` : '1 Acción');
  $('#turnChoicesPanel')?.classList.toggle('is-planning', isWaiting);

  const swapBtn = $('#quickSwapWeaponBtn');
  const swapPanel = $('#quickWeaponSwapPanel');
  if (swapBtn && swapPanel) {
    swapPanel.hidden = !pwaState.quickSwapOpen;
    swapBtn.setAttribute('aria-expanded', pwaState.quickSwapOpen ? 'true' : 'false');
    swapBtn.classList.toggle('active', pwaState.quickSwapOpen);
    if (pwaState.quickSwapOpen) renderWeaponSwapList($('#quickWeaponSwapList'), c, onRerenderApp, '#quickCombatSwapToggle');
  }

  const catalog = buildTurnMoveCatalog(c, effectiveRes, selectedTarget);
  const filter = renderTurnTypeFilters(effectiveRes, catalog, isWaiting, () => renderTurnChooser(c, res, onPickMove, onRerenderApp));
  const showSpent = pwaState.showSpentOptions || filter !== 'all';

  let totalSpent = 0;
  const allow = key => isSectionAllowedByFilter(key, filter);
  const hideSec = sel => { const el = $(sel); if (el) el.hidden = true; };
  if (allow('weapons')) totalSpent += renderChoiceSection('#weaponChoicesWrap', '#weaponCards', catalog.weapons, showSpent, onPickMove);
  else hideSec('#weaponChoicesWrap');
  if (allow('spells')) totalSpent += renderChoiceSection('#turnSpellsWrap', '#turnSpellCards', catalog.spells, showSpent, onPickMove);
  else hideSec('#turnSpellsWrap');
  if (allow('bonus')) totalSpent += renderChoiceSection('#bonusChoicesWrap', '#bonusCards', catalog.bonus, showSpent, onPickMove);
  else hideSec('#bonusChoicesWrap');
  if (allow('standard')) totalSpent += renderChoiceSection('#stdChoicesWrap', '#standardCards', catalog.standard, showSpent, onPickMove);
  else hideSec('#stdChoicesWrap');

  const moveWrap = $('#moveChoicesWrap');
  const moveRoot = $('#moveCards');
  moveRoot.replaceChildren();
  const rem = Number(effectiveRes.movementMeters) || 0;
  moveWrap.hidden = !allow('move') || (rem <= 0 && !showSpent);
  if (!moveWrap.hidden) {
    $('#moveBlockHint').textContent = `${formatMeters(rem, true)} m`;
    const distOptions = [1.5, 3, 4.5, 6].filter(d => d < rem);
    if (rem > 0) distOptions.push(rem);
    distOptions.forEach(d => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'move-dist-pill';
      b.textContent = d === rem ? `Todo (${formatMeters(d, true)} m)` : `${formatMeters(d, true)} m`;
      b.addEventListener('click', () => onPickMove({
        id: `move-${d}`, kind: 'movement', resourceKind: 'movement', icon: '⌁',
        title: `Desplazarse ${formatMeters(d, true)} m`, distanceMeters: d,
        costLabel: 'Movimiento', preview: `${formatMeters(d, true)} m`,
        desc: `Descuenta ${formatMeters(d, true)} m de tus ${formatMeters(rem, true)} m.`, available: true
      }));
      moveRoot.append(b);
    });
  }
  if (allow('reactions')) {
    totalSpent += renderChoiceSection('#reactionChoicesWrap', '#reactionCards', catalog.reactions, showSpent, onPickMove);
  } else hideSec('#reactionChoicesWrap');

  $('#turnDoneCallout').hidden = isWaiting || !allMainSpent;
  const spentBtn = $('#toggleSpentMovesBtn');
  spentBtn.hidden = isWaiting || totalSpent === 0;
  spentBtn.textContent = showSpent ? 'Ocultar gastadas' : `Ver gastadas (${totalSpent})`;

  const live = isLiveConnected();
  const showEndDock = !isWaiting && !pwaState.selectedMove && pwaState.activeTab === 'turn';
  const endBar = $('#endTurnBar');
  const endBtn = $('#endTurnBtn');
  endBar.hidden = !showEndDock;
  $('#playerShell')?.classList.toggle('has-docked-endturn', showEndDock);
  endBtn.classList.toggle('ready', allMainSpent && !isWaiting);
  endBtn.disabled = live && isWaiting;
  endBtn.textContent = live ? '✓ Fin de turno' : '✓ Fin de turno (nuevo)';
}
