import { getSpellSlotEntries } from '../../domain/combat/spell-rules.js';
import { emitToast, notify, saveState, uiState } from '../../application/store/encounter-store.js';
import { useCounter } from '../../application/use-cases/class-actions.js';
import { addLog } from '../../application/use-cases/combat-log.js';
import { openCharacterSheetDialog } from '../renderers/sheet-init-renderer.js';
import { openDmSessionPrep } from '../controllers/dm-session-prep-controller.js';
import { openSavePromptMenuAt } from '../controllers/save-prompt-controller.js';
import { buildDiceStrip } from './dm-map-actor-vitals.js';

function adjustCounter(c, cnt, delta) {
  const next = Math.max(0, Math.min(cnt.max, (cnt.remaining ?? 0) + delta));
  if (next === cnt.remaining) return;
  cnt.remaining = next;
  addLog(c.name, delta < 0 ? `gasta ${cnt.name}` : `recupera ${cnt.name}`, `Quedan ${cnt.remaining}/${cnt.max}`, '✧');
  saveState('all');
}

function buildSlotTrackerCard(c) {
  const slotEntries = getSpellSlotEntries(c);
  const slotKeys = new Set(slotEntries.map(s => s.key));
  const extraCounters = (c.limitedUses || []).filter(u => !slotKeys.has(u.key) && !/^spell-slot-/.test(u.key));

  const card = document.createElement('div');
  card.className = 'basic-slots-card';

  const head = document.createElement('div');
  head.className = 'basic-slots-head';
  head.innerHTML = '<span>✧ ESPACIOS DE CONJURO</span>';
  if (slotEntries.length || extraCounters.length) {
    const restBtn = document.createElement('button');
    restBtn.type = 'button';
    restBtn.className = 'mini-btn';
    restBtn.textContent = '↺ Recuperar';
    restBtn.title = 'Restaurar todos los espacios y usos de este personaje';
    restBtn.addEventListener('click', () => {
      slotEntries.forEach(s => { const cnt = useCounter(s.key, c); if (cnt) cnt.remaining = cnt.max; });
      extraCounters.forEach(u => { u.remaining = u.max; });
      addLog(c.name, 'recupera todos sus espacios de conjuro y usos', 'Descanso largo', '↺');
      saveState('all');
      emitToast(`↺ Espacios y usos de ${c.name} restaurados`);
    });
    head.append(restBtn);
  }
  card.append(head);

  if (!slotEntries.length) {
    const empty = document.createElement('small');
    empty.className = 'basic-slots-empty';
    empty.textContent = c.type === 'enemy' ? 'Adversario sin espacios de conjuro.' : 'Este personaje no usa espacios de conjuro.';
    card.append(empty);
  } else {
    slotEntries.forEach(s => {
      const cnt = useCounter(s.key, c);
      if (!cnt) return;
      const row = document.createElement('div');
      row.className = 'basic-slot-row';

      const lbl = document.createElement('b');
      lbl.textContent = `Nv.${s.level}`;

      const pips = document.createElement('div');
      pips.className = 'basic-slot-pips';
      for (let i = 0; i < cnt.max; i += 1) {
        const pip = document.createElement('button');
        pip.type = 'button';
        const filled = i < cnt.remaining;
        pip.className = `basic-slot-pip${filled ? ' is-avail' : ''}`;
        pip.setAttribute('aria-label', `Espacio nivel ${s.level}: ${filled ? 'disponible, clic para gastar' : 'gastado, clic para recuperar'}`);
        pip.addEventListener('click', () => adjustCounter(c, cnt, filled ? -1 : 1));
        pips.append(pip);
      }

      const controls = document.createElement('div');
      controls.className = 'basic-slot-btns';
      const minus = document.createElement('button');
      minus.type = 'button'; minus.textContent = '−'; minus.disabled = cnt.remaining <= 0;
      minus.setAttribute('aria-label', `Gastar espacio nivel ${s.level}`);
      minus.addEventListener('click', () => adjustCounter(c, cnt, -1));
      const count = document.createElement('span');
      count.textContent = `${cnt.remaining}/${cnt.max}`;
      const plus = document.createElement('button');
      plus.type = 'button'; plus.textContent = '+'; plus.disabled = cnt.remaining >= cnt.max;
      plus.setAttribute('aria-label', `Recuperar espacio nivel ${s.level}`);
      plus.addEventListener('click', () => adjustCounter(c, cnt, 1));
      controls.append(minus, count, plus);

      row.append(lbl, pips, controls);
      card.append(row);
    });
  }

  if (extraCounters.length) {
    const sub = document.createElement('div');
    sub.className = 'basic-slots-subhead';
    sub.textContent = '✦ USOS LIMITADOS';
    card.append(sub);

    extraCounters.slice(0, 6).forEach(cnt => {
      const row = document.createElement('div');
      row.className = 'basic-slot-row is-use';
      const lbl = document.createElement('span');
      lbl.className = 'basic-use-name';
      lbl.textContent = cnt.name;

      const controls = document.createElement('div');
      controls.className = 'basic-slot-btns';
      const minus = document.createElement('button');
      minus.type = 'button'; minus.textContent = '−'; minus.disabled = cnt.remaining <= 0;
      minus.setAttribute('aria-label', `Gastar 1 uso de ${cnt.name}`);
      minus.addEventListener('click', () => adjustCounter(c, cnt, -1));
      const count = document.createElement('span');
      count.textContent = `${cnt.remaining}/${cnt.max}`;
      const plus = document.createElement('button');
      plus.type = 'button'; plus.textContent = '+'; plus.disabled = cnt.remaining >= cnt.max;
      plus.setAttribute('aria-label', `Recuperar 1 uso de ${cnt.name}`);
      plus.addEventListener('click', () => adjustCounter(c, cnt, 1));
      controls.append(minus, count, plus);
      row.append(lbl, controls);
      card.append(row);
    });
  }

  return card;
}

export function renderBasicMapActorPanel(root, { c, head, vitals, inspectStrip }) {
  const mc = uiState.mapCombat;
  root.replaceChildren();
  if (inspectStrip) root.append(inspectStrip);
  root.append(head, vitals);

  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.className = 'outline-btn basic-save-btn';
  saveBtn.textContent = `🛡 Pedir salvación a ${c.name}`;
  saveBtn.addEventListener('click', e => {
    const r = e.currentTarget.getBoundingClientRect();
    openSavePromptMenuAt(c, r.right + 8, r.top);
  });
  root.append(saveBtn);

  const scroll = document.createElement('div');
  scroll.className = 'left-actions-scroll';
  scroll.append(buildSlotTrackerCard(c));
  root.append(scroll);

  if (mc.diceOpen) root.append(buildDiceStrip(c));

  const foot = document.createElement('div');
  foot.className = 'left-foot';
  const sheetBtn = document.createElement('button');
  sheetBtn.type = 'button'; sheetBtn.className = 'outline-btn'; sheetBtn.textContent = '📋 Ficha';
  sheetBtn.addEventListener('click', () => openCharacterSheetDialog());
  const prepBtn = document.createElement('button');
  prepBtn.type = 'button'; prepBtn.className = 'outline-btn'; prepBtn.textContent = '⚙ Sesión';
  prepBtn.title = 'Elegir maestrías y conjuros preparados para esta sesión';
  prepBtn.hidden = c.type === 'enemy';
  prepBtn.addEventListener('click', () => openDmSessionPrep(c));
  const diceBtn = document.createElement('button');
  diceBtn.type = 'button'; diceBtn.className = `outline-btn${mc.diceOpen ? ' tool-active' : ''}`; diceBtn.textContent = '🎲 Dados';
  diceBtn.addEventListener('click', () => { mc.diceOpen = !mc.diceOpen; notify('map'); });
  foot.append(sheetBtn, prepBtn, diceBtn);
  root.append(foot);
}
