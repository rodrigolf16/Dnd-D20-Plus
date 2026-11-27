import { formatMeters } from '../../domain/shared/formatters.js';
import { hasMellarAccess } from '../../domain/combat/combatant-features.js';
import { $ } from '../shared/dom.js';
import { isLiveConnected, pwaState } from './pwa-state.js';
import { buildTurnMoveCatalog } from './turn-move-builder.js';

function createMoveChoiceButton(move, onPick) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `move-choice-card${move.available ? '' : ' spent'}${move.rangeBadge ? ` range-${move.rangeBadge}` : ''}`;
  btn.innerHTML = `<span class="move-choice-ico"></span><div class="move-choice-body"><b></b><small></small></div><div class="move-choice-right"><span class="move-preview"></span><i class="move-arrow">→</i></div>`;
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

function renderWaitingTurnMode(c, res, payload) {
  const card = $('#waitingTurnCard');
  if (!card) return false;
  const live = isLiveConnected();
  const isMyTurn = !live || !payload?.activeTurnId || payload.activeTurnId === c.id;
  if (isMyTurn) {
    card.hidden = true;
    $('#turnGuideBox').hidden = false;
    return false;
  }

  card.hidden = false;
  const order = (payload.initiativeOrder || []).filter(x => !x.defeated);
  const activeIdx = order.findIndex(x => x.active);
  const myIdx = order.findIndex(x => x.id === c.id);
  const turnsAway = (activeIdx >= 0 && myIdx >= 0) ? ((myIdx - activeIdx + order.length) % order.length) : null;

  $('#waitingQueueBadge').textContent = turnsAway === 1 ? '¡Sos el siguiente!' : turnsAway ? `Faltan ${turnsAway} turnos` : `Ronda ${payload.round || 1}`;
  $('#waitingTurnTitle').textContent = `Actúa ahora: ${payload.activeTurnName || 'otro combatiente'}`;
  $('#waitingTurnDesc').textContent = res.reaction
    ? 'Tu Reacción está lista abajo. Tocá «Ver mis acciones» si querés ir planeando tu turno.'
    : 'Ya usaste tu Reacción. Podés planear tu próximo turno o revisar tus tiradas.';

  const qStrip = $('#waitingQueueStrip');
  qStrip.replaceChildren();
  for (let i = 0; i < Math.min(5, order.length); i += 1) {
    const entry = order[(Math.max(0, activeIdx) + i) % order.length];
    const chip = document.createElement('span');
    chip.className = `queue-chip${entry.active ? ' now' : entry.id === c.id ? ' me' : ''}`;
    chip.textContent = entry.id === c.id ? `★ ${entry.name}` : entry.name;
    qStrip.append(chip);
  }

  const planBtn = $('#togglePlanAheadBtn');
  planBtn.textContent = pwaState.planAhead ? '🙈 Ocultar acciones (solo esperar)' : '👁 Planear mi próximo turno';
  $('#turnGuideBox').hidden = !pwaState.planAhead;
  return !pwaState.planAhead;
}

function renderMobileTargetsStrip(c, onRerender) {
  const strip = $('#mobileTargetsStrip');
  if (!strip) return null;
  const targets = Array.isArray(c.visibleTargets) ? c.visibleTargets : [];
  strip.replaceChildren();
  if (!targets.length) { strip.hidden = true; return null; }

  strip.hidden = false;
  const lbl = document.createElement('span');
  lbl.className = 'targets-strip-lbl';
  lbl.textContent = 'Enemigos visibles (alcance):';
  strip.append(lbl);

  let selected = targets.find(t => t.id === pwaState.selectedTargetId) || targets[0];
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

export function renderTurnChooser(c, res, onPickMove) {
  const payload = pwaState.livePayload;
  const waitingCompact = renderWaitingTurnMode(c, res, payload);
  const selectedTarget = renderMobileTargetsStrip(c, () => renderTurnChooser(c, res, onPickMove));

  const hasMellar = hasMellarAccess(c);
  const canAttack = res.action || (res.attackSequenceOpen && res.attacksRemaining > 0);
  const parts = [];
  if (canAttack) {
    parts.push(res.maxAttacks > 1
      ? `Atacar (${res.attacksRemaining}/${res.maxAttacks}${hasMellar && !res.nickUsed ? ' + Mellar' : ''})`
      : 'Acción principal');
  } else if (hasMellar && res.baseAttackMade && !res.nickUsed) {
    parts.push('Mellar gratis');
  }
  if (res.bonus) parts.push('Adicional');
  if (res.movement) parts.push(`${formatMeters(res.movementMeters, true)} m`);

  const allMainSpent = parts.length === 0;
  const badge = $('#turnGuideBadge');
  badge.textContent = allMainSpent ? 'Listo para cerrar' : 'Elegí qué hacer';
  badge.className = `guide-tag${allMainSpent ? ' done' : ''}`;
  $('#turnGuideText').textContent = allMainSpent
    ? `Completaste tus movimientos.${res.reaction ? ' Tu Reacción queda lista.' : ''}`
    : `Te queda: ${parts.join(' · ')}.${res.spellSlotSpent ? ' (Espacio 1/turno ya usado).' : ''}`;

  $('#attackBlockHint').textContent = res.maxAttacks > 1 ? `Quedan ${res.attacksRemaining}/${res.maxAttacks} ataques` : '1 Acción';

  const catalog = buildTurnMoveCatalog(c, res, selectedTarget);
  const showSpent = pwaState.showSpentOptions;

  let totalSpent = 0;
  if (waitingCompact) {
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
    const rem = Number(res.movementMeters) || 0;
    moveWrap.hidden = rem <= 0 && !showSpent;
    $('#moveBlockHint').textContent = `${formatMeters(rem, true)} m restantes`;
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

  $('#turnDoneCallout').hidden = waitingCompact || !allMainSpent;
  const spentBtn = $('#toggleSpentMovesBtn');
  spentBtn.hidden = waitingCompact || totalSpent === 0;
  spentBtn.textContent = showSpent ? 'Ocultar movimientos gastados' : `Ver movimientos ya gastados (${totalSpent})`;

  const live = isLiveConnected();
  const isMyTurn = !live || pwaState.livePayload?.activeTurnId === c.id;
  const endBtn = $('#endTurnBtn');
  const endHint = $('#endTurnHint');
  endBtn.classList.toggle('ready', allMainSpent && isMyTurn);
  endBtn.disabled = live && !isMyTurn;
  if (live) {
    endBtn.textContent = isMyTurn ? '✓ Fin de turno' : '⏳ Esperando tu turno…';
    endHint.textContent = isMyTurn ? 'Avisa al DM y pasa al siguiente en iniciativa.' : `Turno actual: ${payload?.activeTurnName || 'en curso'}.`;
  } else {
    endBtn.textContent = '✓ Fin de turno (nuevo turno)';
    endHint.textContent = 'Reinicia tus acciones y movimiento para tu próxima ronda.';
  }
}
