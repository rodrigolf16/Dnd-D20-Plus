import { signed } from '../../domain/shared/formatters.js';
import { byId, getState, postVttMessage } from '../../application/store/encounter-store.js';
import {
  dismissSavingThrow,
  getCombatantSaveBonus,
  requestSavingThrow,
  resolveSavingThrow,
  SAVE_ABILITIES
} from '../../application/use-cases/save-prompt-actions.js';
import { rollDice3D } from '../dice3d/dice-tray-overlay.js';
import { $ } from '../shared/dom.js';
import { showMapMenuAt } from '../map/dm-map-context-menu.js';

let lastChosenDc = 13;

function ensureDmSaveBanner() {
  let el = $('#dmSavePromptBanner');
  if (el) return el;
  const anchor = $('#mobileActionBanner') || $('.content');
  if (!anchor) return null;
  el = document.createElement('div');
  el.id = 'dmSavePromptBanner';
  el.className = 'dm-save-banner';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.hidden = true;
  if (anchor.id === 'mobileActionBanner') anchor.insertAdjacentElement('afterend', el);
  else anchor.prepend(el);
  return el;
}

export function renderDmSavePromptBanner() {
  const el = ensureDmSaveBanner();
  if (!el) return;
  const sp = getState()?.activeSavePrompt;
  if (!sp) {
    el.hidden = true;
    el.replaceChildren();
    return;
  }

  el.hidden = false;
  el.replaceChildren();

  const textWrap = document.createElement('div');
  textWrap.className = 'dm-save-banner-text';
  const title = document.createElement('b');
  title.textContent = `🛡 Tirada de Salvación: ${sp.targetName} → ${sp.abilityLabel} (CD ${sp.dc})`;
  const sub = document.createElement('span');
  sub.textContent = `Bono ${signed(sp.saveBonus)}${sp.sourceName ? ` · ${sp.sourceName}` : ''}${sp.effectNote ? ` · ${sp.effectNote}` : ''}`;
  textWrap.append(title, sub);

  const actions = document.createElement('div');
  actions.className = 'dm-save-banner-actions';

  const rollBtn = document.createElement('button');
  rollBtn.type = 'button';
  rollBtn.className = 'primary-btn mini-map-btn';
  rollBtn.textContent = `🎲 Tirar 3D (${signed(sp.saveBonus)})`;
  rollBtn.addEventListener('click', async () => {
    const res = await rollDice3D({
      dice: [{ sides: 20, count: 1 }],
      modifier: Number(sp.saveBonus) || 0,
      label: `Salv. ${sp.abilityShort} · ${sp.targetName} (CD ${sp.dc})`,
      theme: sp.targetType === 'enemy' ? 'crimson' : 'gold',
      targetAc: sp.dc,
      targetName: `CD ${sp.dc}`,
      revealAc: true,
      onBroadcast: spec => postVttMessage({ type: 'DICE_3D_ROLL', spec })
    });
    const passed = (res.total ?? 0) >= sp.dc;
    resolveSavingThrow({ outcome: passed ? 'pass' : 'fail', rollTotal: res.total });
  });

  const passBtn = document.createElement('button');
  passBtn.type = 'button';
  passBtn.className = 'outline-btn mini-map-btn save-pass-btn';
  passBtn.textContent = '✓ Éxito';
  passBtn.addEventListener('click', () => resolveSavingThrow({ outcome: 'pass' }));

  const failBtn = document.createElement('button');
  failBtn.type = 'button';
  failBtn.className = 'outline-btn mini-map-btn save-fail-btn';
  failBtn.textContent = '✕ Fallo';
  failBtn.addEventListener('click', () => resolveSavingThrow({ outcome: 'fail' }));

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'outline-btn mini-map-btn';
  closeBtn.setAttribute('aria-label', 'Cerrar aviso de tirada de salvación');
  closeBtn.textContent = '×';
  closeBtn.addEventListener('click', dismissSavingThrow);

  actions.append(rollBtn, passBtn, failBtn, closeBtn);
  el.append(textWrap, actions);
}

export function openSavePromptMenuAt(targetOrId, clientX, clientY) {
  const c = typeof targetOrId === 'string' ? byId(targetOrId) : targetOrId;
  if (!c) return;
  showMapMenuAt(clientX, clientY, (root, close) => {
    const hd = document.createElement('div');
    hd.className = 'map-ctx-head';
    hd.innerHTML = '<b></b><small>Elegí CD y atributo (avisa en DM, TV y celular)</small>';
    hd.querySelector('b').textContent = `🛡 Pedir salvación a ${c.name}`;
    root.append(hd);

    const dcRow = document.createElement('div');
    dcRow.className = 'ctx-save-dc-row';
    const dcLbl = document.createElement('label');
    dcLbl.textContent = 'CD:';
    const dcInp = document.createElement('input');
    dcInp.type = 'number';
    dcInp.inputMode = 'numeric';
    dcInp.min = '1';
    dcInp.max = '30';
    dcInp.value = String(lastChosenDc);
    dcInp.setAttribute('aria-label', 'Clase de dificultad de la salvación');
    dcInp.addEventListener('input', () => {
      const v = Number(dcInp.value);
      if (Number.isFinite(v) && v >= 1) lastChosenDc = v;
    });
    dcRow.append(dcLbl, dcInp);
    [12, 13, 14, 15, 16].forEach(preset => {
      const pBtn = document.createElement('button');
      pBtn.type = 'button';
      pBtn.className = `ctx-dc-chip${lastChosenDc === preset ? ' active' : ''}`;
      pBtn.textContent = String(preset);
      pBtn.addEventListener('click', () => {
        lastChosenDc = preset;
        dcInp.value = String(preset);
        dcRow.querySelectorAll('.ctx-dc-chip').forEach(x => x.classList.toggle('active', x === pBtn));
      });
      dcRow.append(pBtn);
    });
    root.append(dcRow);

    SAVE_ABILITIES.forEach(ab => {
      const bonus = getCombatantSaveBonus(c, ab.key);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'map-ctx-item';
      btn.setAttribute('role', 'menuitem');
      btn.innerHTML = `<span class="map-ctx-ico" aria-hidden="true">🛡</span><span class="map-ctx-lbl"></span><small class="map-ctx-sub"></small>`;
      btn.querySelector('.map-ctx-lbl').textContent = `${ab.label} (${ab.short})`;
      btn.querySelector('.map-ctx-sub').textContent = `Bono ${signed(bonus)}`;
      btn.addEventListener('click', () => {
        const dc = Math.max(1, Number(dcInp.value) || lastChosenDc);
        lastChosenDc = dc;
        close();
        requestSavingThrow({ target: c, ability: ab.key, dc, sourceName: 'Pedido del DM' });
      });
      root.append(btn);
    });
  });
}
