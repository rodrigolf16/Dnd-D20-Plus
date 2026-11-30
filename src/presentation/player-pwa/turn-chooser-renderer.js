import { formatMeters } from '../../domain/shared/formatters.js';
import { hasMellarAccess } from '../../domain/combat/combatant-features.js';
import { $ } from '../shared/dom.js';
import { isLiveConnected, pwaState } from './pwa-state.js';
import { buildTurnMoveCatalog } from './turn-move-builder.js';
import { renderWeaponSwapList } from './inventory-tab-renderer.js';

function createMoveChoiceButton(move, onPick) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `move-choice-card${move.available ? '' : ' spent'}${move.rangeBadge ? ` range-${move.rangeBadge}` : ''}`;
  btn.innerHTML = `<span class="move-choice-ico" aria-hidden="true"></span><div class="move-choice-body"><b></b><small></small></div><div class="move-choice-right"><span class="move-preview"></span><i class="move-arrow" aria-hidden="true">→</i></div>`;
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

function renderWaitingTurnMode(c, res, payload) {
  const card = $('#waitingTurnCard');
  const live = isLiveConnected();
  if (!card || !live || !payload?.activeTurnId || payload.activeTurnId === c.id) {
    if (card) card.hidden = true;
    return { isWaiting: false, hidePlan: false };
  }
  card.hidden = false;
  const order = (payload.initiativeOrder || []).filter(x => !x.defeated);
  const activeIdx = order.findIndex(x => x.active);
  const myIdx = order.findIndex(x => x.id === c.id);
  const turnsAway = (activeIdx >= 0 && myIdx >= 0) ? ((myIdx - activeIdx + order.length) % order.length) : null;

  $('#waitingRoundBadge').textContent = `RONDA ${payload.round || 1}`;
  $('#waitingQueueBadge').textContent = turnsAway === 1 ? '¡Sos el siguiente!' : turnsAway ? `Faltan ${turnsAway} turnos` : 'En espera';
  $('#waitingTurnTitle').textContent = `Actúa ahora: ${payload.activeTurnName || 'otro combatiente'}`;
  $('#waitingTurnDesc').textContent = res.reaction
    ? 'Todavía no es tu turno · Tu Reacción está lista y abajo podés ir planeando tu jugada.'
    : 'Todavía no es tu turno · Abajo podés ir viendo qué vas a hacer cuando te toque.';

  const qStrip = $('#waitingQueueStrip');
  qStrip.replaceChildren();
  for (let i = 0; i < Math.min(5, order.length); i += 1) {
    const entry = order[(Math.max(0, activeIdx) + i) % order.length];
    const chip = document.createElement('span');
    chip.className = `queue-chip${entry.active ? ' now' : entry.id === c.id ? ' me' : ''}`;
    chip.textContent = entry.id === c.id ? `★ ${entry.name}` : entry.name;
    qStrip.append(chip);
  }
  $('#togglePlanAheadBtn').textContent = pwaState.planAhead ? '🙈 Ocultar plan de turno' : '👁 Ver qué puedo hacer en mi turno';
  return { isWaiting: true, hidePlan: !pwaState.planAhead };
}

function renderMobileTargetsStrip(c, hideStrip, onRerender) {
  const strip = $('#mobileTargetsStrip');
  if (!strip) return null;
  const targets = Array.isArray(c.visibleTargets) ? c.visibleTargets : [];
  strip.replaceChildren();
  if (!targets.length || hideStrip) { strip.hidden = true; return null; }

  strip.hidden = false;
  const lbl = document.createElement('span');
  lbl.className = 'targets-strip-lbl';
  lbl.textContent = '🎯 Objetivo en rango:';
  strip.append(lbl);

  const selected = targets.find(t => t.id === pwaState.selectedTargetId) || targets[0];
  pwaState.selectedTargetId = selected?.id || '';

  targets.forEach(t => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `mob-target-chip${t.id === selected?.id ? ' active' : ''}`;
    const dist = t.distanceM != null ? `${formatMeters(t.distanceM, true)} m` : 'en mapa';
    b.textContent = `${t.name} · ${dist}${t.lineBlocked ? ' 🧱' : ''}`;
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
  const { isWaiting, hidePlan } = renderWaitingTurnMode(c, res, payload);
  const effectiveRes = isWaiting ? buildNextTurnPreviewResources(c, res) : res;
  const selectedTarget = renderMobileTargetsStrip(c, hidePlan, () => renderTurnChooser(c, res, onPickMove, onRerenderApp));

  const hasMellar = hasMellarAccess(c);
  const canAttack = effectiveRes.action || (effectiveRes.attackSequenceOpen && effectiveRes.attacksRemaining > 0);
  const hasAnyMain = canAttack || (hasMellar && effectiveRes.baseAttackMade && !effectiveRes.nickUsed) || effectiveRes.bonus || effectiveRes.movement;
  const allMainSpent = !isWaiting && !hasAnyMain;

  $('#attackBlockHint').textContent = isWaiting
    ? `Próximo turno (${effectiveRes.maxAttacks} ${effectiveRes.maxAttacks > 1 ? 'ataques' : 'ataque'})`
    : (effectiveRes.maxAttacks > 1 ? `Quedan ${effectiveRes.attacksRemaining}/${effectiveRes.maxAttacks}` : '1 Acción');

  const planBanner = $('#planningModeBanner');
  if (planBanner) planBanner.hidden = !(isWaiting && !hidePlan);
  $('#turnChoicesPanel')?.classList.toggle('is-planning', isWaiting && !hidePlan);

  const swapBtn = $('#quickSwapWeaponBtn');
  const swapPanel = $('#quickWeaponSwapPanel');
  if (swapBtn && swapPanel) {
    swapPanel.hidden = !pwaState.quickSwapOpen;
    swapBtn.setAttribute('aria-expanded', pwaState.quickSwapOpen ? 'true' : 'false');
    swapBtn.classList.toggle('active', pwaState.quickSwapOpen);
    if (pwaState.quickSwapOpen) {
      renderWeaponSwapList($('#quickWeaponSwapList'), c, onRerenderApp, '#quickCombatSwapToggle');
    }
  }

  const catalog = buildTurnMoveCatalog(c, effectiveRes, selectedTarget);
  const showSpent = pwaState.showSpentOptions;

  let totalSpent = 0;
  if (hidePlan) {
    ['#moveChoicesWrap', '#weaponChoicesWrap', '#turnSpellsWrap', '#bonusChoicesWrap', '#stdChoicesWrap'].forEach(sel => {
      const el = $(sel);
      if (el) el.hidden = true;
    });
  } else {
    totalSpent += renderChoiceSection('#weaponChoicesWrap', '#weaponCards', catalog.weapons, showSpent, onPickMove);
    totalSpent += renderChoiceSection('#turnSpellsWrap', '#turnSpellCards', catalog.spells, showSpent, onPickMove);
    totalSpent += renderChoiceSection('#bonusChoicesWrap', '#bonusCards', catalog.bonus, showSpent, onPickMove);
    totalSpent += renderChoiceSection('#stdChoicesWrap', '#standardCards', catalog.standard, showSpent, onPickMove);

    const moveWrap = $('#moveChoicesWrap');
    const moveRoot = $('#moveCards');
    moveRoot.replaceChildren();
    const rem = Number(effectiveRes.movementMeters) || 0;
    moveWrap.hidden = rem <= 0 && !showSpent;
    $('#moveBlockHint').textContent = isWaiting ? `Hasta ${formatMeters(rem, true)} m` : `${formatMeters(rem, true)} m restantes`;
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
        desc: `Consume ${formatMeters(d, true)} m de tus ${formatMeters(rem, true)} m disponibles.`, available: true
      }));
      moveRoot.append(b);
    });
  }
  totalSpent += renderChoiceSection('#reactionChoicesWrap', '#reactionCards', catalog.reactions, showSpent, onPickMove);

  $('#turnDoneCallout').hidden = isWaiting || !allMainSpent;
  const spentBtn = $('#toggleSpentMovesBtn');
  spentBtn.hidden = isWaiting || totalSpent === 0;
  spentBtn.textContent = showSpent ? 'Ocultar acciones gastadas' : `Ver acciones ya gastadas (${totalSpent})`;

  const live = isLiveConnected();
  const isMyTurn = !isWaiting;
  const showEndDock = isMyTurn && !pwaState.selectedMove && pwaState.activeTab === 'turn';
  const endBar = $('#endTurnBar'); const endBtn = $('#endTurnBtn'); const endHint = $('#endTurnHint');
  endBar.hidden = !showEndDock;
  $('#playerShell')?.classList.toggle('has-docked-endturn', showEndDock);
  endBtn.classList.toggle('ready', allMainSpent && isMyTurn);
  endBtn.disabled = live && !isMyTurn;
  endBtn.textContent = live ? '✓ Fin de turno' : '✓ Fin de turno (nuevo turno)';
  endHint.textContent = live
    ? (allMainSpent ? 'Todo listo — tocá para pasar al siguiente.' : 'Avisá al DM cuando termines tu turno.')
    : 'Reinicia tus acciones y movimiento para la próxima ronda.';
}
