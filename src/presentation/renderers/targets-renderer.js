import { hpClass, signed } from '../../domain/shared/formatters.js';
import { getPerception } from '../../domain/combat/combatant-stats.js';
import { getEffectiveAc } from '../../domain/combat/condition-rules.js';
import { googleImagesUrl } from '../../infrastructure/browser/enemy-image-search.js';
import { byId, emitToast, getState, notify, saveState, uiState, viewed } from '../../application/store/encounter-store.js';
import { adjustHp } from '../../application/use-cases/hp-actions.js';
import { cloneEnemy, removeCombatant } from '../../application/use-cases/combatant-crud.js';
import { inspectCombatant, swapInitiativePositions } from '../../application/use-cases/turn-flow.js';
import { $ } from '../shared/dom.js';

function makeMiniButton(txt, title, ariaLabel, fn, clsBtn = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = txt;
  b.title = title;
  b.setAttribute('aria-label', ariaLabel);
  if (clsBtn) b.className = clsBtn;
  b.addEventListener('click', e => { e.stopPropagation(); fn(); });
  return b;
}

function handleTurnRowClick(id) {
  if (uiState.swapMode) {
    if (!uiState.swapFirstId) {
      uiState.swapFirstId = id;
      const b = $('#swapBannerText');
      if (b) b.textContent = `Seleccionado: ${byId(id)?.name || ''}. Tocá el segundo combatiente para intercambiar puestos.`;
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
  inspectCombatant(id);
}

function buildStatusChips(c, v, state) {
  const fx = [];
  if (c.defeated || c.hp <= 0) fx.push('☠ Caído');
  if (c.id === state.currentTargetId) fx.push('🎯 Objetivo');
  if (v && v.markedTargetId === c.id) fx.push('◎ Marca (+1d6)');
  else {
    const marker = state.combatants.find(x => x.markedTargetId === c.id);
    if (marker) fx.push(`◎ Marca: ${marker.name}`);
  }
  if (c.raging) fx.push('🔥 Furia');
  if (c.concentration?.spell) fx.push(`◎ ${c.concentration.spell}`);
  (c.conditions || []).slice(0, 2).forEach(cond => fx.push(cond));
  return fx;
}

export function renderTargets(openHpDialog) {
  const state = getState();
  const root = $('#targetList');
  if (!root) return;
  root.replaceChildren();
  const v = viewed();

  if (!state.combatants.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-targets';
    empty.textContent = 'Añadí un adversario con ＋ para empezar el encuentro.';
    root.append(empty);
    return;
  }

  state.combatants.forEach(c => {
    const isActive = c.id === state.activeTurnId;
    const isInspected = c.id === state.viewedId && !isActive;
    const isTarget = c.id === state.currentTargetId;
    const isDown = !!(c.defeated || c.hp <= 0);
    const isSwap = uiState.swapMode && uiState.swapFirstId === c.id;

    const wrap = document.createElement('div');
    wrap.className = `enc-turn-item${isActive ? ' is-active' : ''}${isInspected ? ' is-inspected' : ''}${isTarget ? ' is-target' : ''}${isDown ? ' is-down' : ''}${isSwap ? ' is-swap' : ''}`;

    const headBtn = document.createElement('button');
    headBtn.type = 'button';
    headBtn.className = 'dm-turn-card enc-turn-btn';
    headBtn.setAttribute('aria-current', isActive ? 'true' : 'false');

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
    hpTxt.textContent = `${c.hp}/${c.maxHp}${c.tempHp ? `+${c.tempHp}T` : ''}`;
    hpRow.append(track, hpTxt);

    const bottom = document.createElement('span');
    bottom.className = 'dm-turn-bottom';
    const fxList = buildStatusChips(c, v, state);
    const fxEl = document.createElement('span');
    fxEl.className = `dm-turn-fx${fxList.length ? '' : ' clean'}`;
    fxEl.textContent = fxList.length ? fxList.join(' · ') : (c.type === 'enemy' ? 'Adversario' : '✓ Normal');
    const ppVal = 10 + (getPerception(c) || 0);
    const ppEl = document.createElement('span');
    ppEl.className = 'dm-turn-pp';
    ppEl.textContent = `PP ${ppVal}`;
    ppEl.title = `Percepción pasiva ${ppVal}`;
    bottom.append(fxEl, ppEl);

    body.append(top, hpRow, bottom);
    headBtn.append(init, body);
    headBtn.addEventListener('click', () => handleTurnRowClick(c.id));
    wrap.append(headBtn);

    const sub = document.createElement('div');
    sub.className = 'enc-turn-actions';

    if (c.id !== v?.id) {
      sub.append(makeMiniButton(
        isTarget ? '🎯 Obj.' : '🎯',
        isTarget ? 'Objetivo actual para daño y ataques' : `Marcar a ${c.name} como objetivo`,
        `Seleccionar a ${c.name} como objetivo`,
        () => {
          state.currentTargetId = c.id;
          saveState('targets');
          emitToast(`${c.name} seleccionado como objetivo`);
        },
        `enc-target-btn${isTarget ? ' active' : ''}`
      ));
    }

    sub.append(
      makeMiniButton('-5', 'Restar 5 PG', `Restar 5 puntos de golpe a ${c.name}`, () => adjustHp(c, -5, 'Ajuste DM')),
      makeMiniButton('-1', 'Restar 1 PG', `Restar 1 punto de golpe a ${c.name}`, () => adjustHp(c, -1, 'Ajuste DM')),
      makeMiniButton('✎', 'Daño, curación o valor exacto de PG', `Ajustar vida personalizada de ${c.name}`, () => openHpDialog(c.id), 'enc-hp-edit-mini'),
      makeMiniButton('+1', 'Sumar 1 PG', `Sumar 1 punto de golpe a ${c.name}`, () => adjustHp(c, 1, 'Curación DM'))
    );

    if (c.type === 'enemy') {
      sub.append(
        makeMiniButton('⧉', 'Clonar adversario (en reserva del mapa)', `Clonar a ${c.name}`, () => cloneEnemy(c.id)),
        makeMiniButton('🔍', 'Buscar imagen en Google', `Buscar imagen de ${c.name} en Google`, () => window.open(googleImagesUrl(c.name), '_blank', 'noopener')),
        makeMiniButton('✕', 'Eliminar adversario', `Eliminar a ${c.name}`, () => removeCombatant(c.id, msg => confirm(msg)), 'remove-enemy-btn')
      );
      const label = document.createElement('label');
      label.className = 'enemy-defeated';
      label.innerHTML = '<input type="checkbox"><span>Caído</span>';
      const chk = label.querySelector('input');
      chk.checked = !!c.defeated;
      chk.setAttribute('aria-label', `Marcar a ${c.name} como derrotado`);
      chk.addEventListener('change', e => {
        c.defeated = e.target.checked;
        if (c.defeated) c.hp = 0;
        else if (c.hp <= 0) c.hp = 1;
        saveState('all');
      });
      sub.append(label);
    }

    wrap.append(sub);
    root.append(wrap);
  });
}
