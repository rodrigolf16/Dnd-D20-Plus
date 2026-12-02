import { formatMeters } from '../../domain/shared/formatters.js';
import { hasFeature, hasHuntersMark, hasLargeForm, hasMellarAccess } from '../../domain/combat/combatant-features.js';
import { getEffectiveSpeed } from '../../domain/combat/condition-rules.js';
import { activeTurnCombatant, emitToast, saveState, viewed } from '../../application/store/encounter-store.js';
import {
  activateSteadyAim,
  toggleFreeObjectInteraction,
  toggleLargeForm,
  toggleRage,
  toggleWildShape
} from '../../application/use-cases/class-actions.js';
import { addLog } from '../../application/use-cases/combat-log.js';
import { restoreTurnResources } from '../../application/use-cases/turn-flow.js';

function makeGroup(title) {
  const grp = document.createElement('div');
  grp.className = 'bmd-group';
  const lbl = document.createElement('span');
  lbl.className = 'bmd-group-lbl';
  lbl.textContent = title;
  const row = document.createElement('div');
  row.className = 'bmd-group-row';
  grp.append(lbl, row);
  return { grp, row };
}

function makeMovePill({ icon, label, tone, available, title = '', onClick }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `bmd-pill tone-${tone}${available ? '' : ' is-spent'}`;
  btn.setAttribute('aria-pressed', String(available));
  if (title) btn.title = title;
  btn.innerHTML = '<i aria-hidden="true"></i><span></span>';
  btn.querySelector('i').textContent = icon;
  btn.querySelector('span').textContent = label;
  btn.addEventListener('click', onClick);
  return btn;
}

function makeMiniBtn(text, title, { disabled = false, ariaLabel = '', onClick }) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'bmd-mini-btn';
  b.textContent = text;
  b.title = title;
  b.disabled = disabled;
  if (ariaLabel) b.setAttribute('aria-label', ariaLabel);
  b.addEventListener('click', onClick);
  return b;
}

function toggleAttackSlot(c, slotType) {
  const maxAtks = Math.max(1, c.turnMaxAttacks || 1);
  const curLeft = c.turnAttacksRemaining ?? (c.turnState.action ? maxAtks : 0);
  const nextLeft = slotType === 'main'
    ? (curLeft >= maxAtks ? Math.max(0, maxAtks - 1) : maxAtks)
    : (curLeft > 0 ? Math.max(0, curLeft - 1) : Math.min(maxAtks, curLeft + 1));
  c.turnAttacksRemaining = nextLeft;
  c.turnState.action = nextLeft >= maxAtks;
  c.attackSequenceOpen = nextLeft > 0 && nextLeft < maxAtks;
  c.turnBaseAttackMade = nextLeft < maxAtks;
  saveState('all');
}

function appendBonusExtras(row, c) {
  if (hasFeature(c, /^furia$/i)) {
    row.append(makeMovePill({ icon: '🔥', label: c.raging ? 'Furia ON' : 'Furia', tone: 'bon', available: c.raging || !!c.turnState.bonus, title: 'Activar o terminar Furia', onClick: () => toggleRage(c) }));
  }
  if (hasLargeForm(c)) {
    row.append(makeMovePill({ icon: '⬆', label: c.largeFormActive ? 'Grande ON' : 'Forma grande', tone: 'bon', available: c.largeFormActive || !!c.turnState.bonus, title: 'Forma grande (2×2)', onClick: () => toggleLargeForm(c) }));
  }
  if (hasFeature(c, /^forma salvaje$/i)) {
    row.append(makeMovePill({ icon: '🐺', label: c.wildShaped ? 'Salvaje ON' : 'F. salvaje', tone: 'bon', available: c.wildShaped || !!c.turnState.bonus, title: 'Activar o salir de Forma salvaje', onClick: () => toggleWildShape(c) }));
  }
  if (hasFeature(c, /punter[ií]a certera/i)) {
    row.append(makeMovePill({ icon: '🎯', label: c.steadyAimActive ? 'Puntería ON' : 'Puntería', tone: 'bon', available: !!c.turnState.bonus && !c.turnMoved, title: 'Puntería certera (Vel. 0 m · Ventaja)', onClick: () => activateSteadyAim(c) }));
  }
  if (hasHuntersMark(c) && c.markedTargetId) {
    row.append(makeMovePill({
      icon: '◎', label: 'Marca ON', tone: 'bon', available: true, title: 'Quitar Marca del cazador',
      onClick: () => { c.markedTargetId = null; c.concentration = null; saveState('all'); emitToast('Marca retirada'); }
    }));
  }
}

export function renderBasicMovesDock(bar, state) {
  const c = viewed() || activeTurnCombatant();
  if (!c) { bar.hidden = true; bar.replaceChildren(); return; }

  bar.hidden = false;
  bar.replaceChildren();

  const actorTag = document.createElement('div');
  actorTag.className = 'bmd-actor';
  actorTag.innerHTML = '<b></b><small>Movimientos del turno</small>';
  actorTag.querySelector('b').textContent = c.name;

  const groupsWrap = document.createElement('div');
  groupsWrap.className = 'bmd-groups-wrap';

  const ts = c.turnState || { action: true, bonus: true, reaction: true, freeObject: true };
  const maxAtks = Math.max(1, c.turnMaxAttacks || 1);
  const atkLeft = c.turnAttacksRemaining ?? (ts.action ? maxAtks : 0);
  const maxSpd = getEffectiveSpeed(c, state.round || 1);
  const remMove = Math.max(0, Number(c.turnMovement ?? maxSpd) || 0);

  const gAct = makeGroup(maxAtks > 1 ? `ACCIÓN (${atkLeft}/${maxAtks})` : 'ACCIÓN');
  if (maxAtks > 1) {
    const extraLeft = Math.max(0, atkLeft - (atkLeft >= maxAtks ? 1 : 0));
    gAct.row.append(
      makeMovePill({ icon: '⚔', label: 'Acción', tone: 'act', available: atkLeft >= maxAtks, title: 'Gastar o restaurar Acción principal', onClick: () => toggleAttackSlot(c, 'main') }),
      makeMovePill({ icon: '⚔', label: maxAtks > 2 ? `Ataque extra (${extraLeft})` : 'Ataque extra', tone: 'extra', available: atkLeft > 0, title: 'Gastar o recuperar Ataque extra', onClick: () => toggleAttackSlot(c, 'extra') })
    );
  } else {
    gAct.row.append(makeMovePill({
      icon: '●', label: 'Acción', tone: 'act', available: !!ts.action, title: 'Gastar o restaurar Acción',
      onClick: () => { c.turnState.action = !c.turnState.action; c.turnAttacksRemaining = c.turnState.action ? 1 : 0; c.attackSequenceOpen = false; saveState('all'); }
    }));
  }
  if (hasMellarAccess(c)) {
    gAct.row.append(makeMovePill({ icon: '⚡', label: 'Mellar', tone: 'extra', available: !c.turnNickUsed, title: 'Ataque extra de arma Ligera (Mellar)', onClick: () => { c.turnNickUsed = !c.turnNickUsed; saveState('all'); } }));
  }

  const gBon = makeGroup('ADICIONAL');
  gBon.row.append(makeMovePill({
    icon: '▲', label: 'Adicional', tone: 'bon', available: !!ts.bonus, title: 'Gastar o restaurar Acción adicional',
    onClick: () => { c.turnState.bonus = !c.turnState.bonus; saveState('all'); }
  }));
  appendBonusExtras(gBon.row, c);

  const gRea = makeGroup('REACCIÓN');
  gRea.row.append(makeMovePill({
    icon: '✦', label: 'Reacción', tone: 'rea', available: !!ts.reaction, title: 'Gastar o restaurar Reacción',
    onClick: () => { c.turnState.reaction = !c.turnState.reaction; saveState('all'); }
  }));

  const gMov = makeGroup('MOVIMIENTO');
  gMov.row.append(
    makeMovePill({
      icon: '⌁', label: `${formatMeters(remMove)}/${formatMeters(maxSpd)} m`, tone: 'mov', available: remMove > 0,
      title: 'Gastar todo o restaurar movimiento',
      onClick: () => { c.turnMovement = remMove > 0 ? 0 : maxSpd; c.turnState.movement = c.turnMovement > 0; saveState('all'); }
    }),
    makeMiniBtn('−1,5m', 'Descontar 1 casilla (1,5 m)', {
      disabled: remMove <= 0,
      onClick: () => { c.turnMovement = Math.max(0, Math.round((remMove - 1.5) * 10) / 10); c.turnState.movement = c.turnMovement > 0; c.turnMoved = true; saveState('all'); }
    }),
    makeMiniBtn('+Correr', `Correr: gasta Acción y suma +${formatMeters(maxSpd)} m`, {
      disabled: !ts.action,
      onClick: () => {
        c.turnState.action = false; c.turnAttacksRemaining = 0;
        c.turnMovement = Math.round((remMove + maxSpd) * 10) / 10; c.turnState.movement = true;
        addLog(c.name, 'usa Correr', `+${formatMeters(maxSpd)} m`, '⚡'); saveState('all');
      }
    })
  );

  const gOther = makeGroup('OTROS');
  gOther.row.append(
    makeMovePill({ icon: '🖐', label: 'Objeto', tone: 'other', available: ts.freeObject !== false, title: 'Interacción gratuita de objeto (1/turno)', onClick: () => toggleFreeObjectInteraction(c) }),
    makeMiniBtn('↺', 'Restaurar todos los movimientos del turno', { ariaLabel: `Restaurar movimientos de ${c.name}`, onClick: () => restoreTurnResources() })
  );

  groupsWrap.append(gAct.grp, gBon.grp, gRea.grp, gMov.grp, gOther.grp);
  bar.append(actorTag, groupsWrap);
}
