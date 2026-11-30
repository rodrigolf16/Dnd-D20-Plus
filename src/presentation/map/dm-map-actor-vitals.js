import { CONDITION_NAMES, CONDITIONS_2024 } from '../../data/rules/conditions.js';
import { formatMeters, hpClass } from '../../domain/shared/formatters.js';
import { getEffectiveSpeed } from '../../domain/combat/condition-rules.js';
import { postVttMessage } from '../../application/store/encounter-store.js';
import { adjustHp, toggleCondition } from '../../application/use-cases/hp-actions.js';
import { isDiceSoundMuted, toggleDiceSoundMuted } from '../dice3d/dice-audio.js';
import { rollDice3D } from '../dice3d/dice-tray-overlay.js';
import { openHpDialog } from '../controllers/combat-controls-controller.js';

export function buildDiceStrip(c) {
  const strip = document.createElement('div');
  strip.className = 'left-dice-strip';
  [20, 12, 10, 8, 6, 4].forEach(sides => {
    const db = document.createElement('button');
    db.type = 'button';
    db.className = 'bg3-die-btn';
    db.textContent = `d${sides}`;
    db.title = `Lanzar 1d${sides} en 3D`;
    db.addEventListener('click', () => rollDice3D({
      dice: [{ sides, count: 1 }],
      label: `${c.name} · 1d${sides}`,
      theme: sides === 20 ? 'gold' : 'obsidian',
      onBroadcast: spec => postVttMessage({ type: 'DICE_3D_ROLL', spec })
    }));
    strip.append(db);
  });
  const muteBtn = document.createElement('button');
  muteBtn.type = 'button';
  muteBtn.className = 'bg3-die-btn';
  muteBtn.setAttribute('aria-label', 'Silenciar o activar sonido de dados');
  muteBtn.textContent = isDiceSoundMuted() ? '🔇' : '🔊';
  muteBtn.addEventListener('click', () => {
    muteBtn.textContent = toggleDiceSoundMuted() ? '🔇' : '🔊';
  });
  strip.append(muteBtn);
  return strip;
}

export function buildActorVitalsBlock(c, state) {
  const wrap = document.createElement('div');
  wrap.className = 'left-hp-block';
  const pct = c.maxHp > 0 ? Math.max(0, Math.min(100, (c.hp / c.maxHp) * 100)) : 0;
  const maxSpd = getEffectiveSpeed(c, state.round);
  wrap.innerHTML = `<div class="left-hp-row"><span class="${pct <= 30 ? 'hp-low' : ''}">♥ ${c.hp}/${c.maxHp}${c.tempHp ? ` +${c.tempHp}T` : ''}</span><span>⌁ ${formatMeters(c.turnMovement ?? maxSpd)}/${formatMeters(maxSpd)} m</span></div><div class="hp-bar"><i style="width:${pct}%" class="${hpClass(c.hp, c.maxHp)}"></i></div>`;

  const hpHint = document.createElement('span');
  hpHint.className = 'left-hp-label';
  hpHint.textContent = 'Ajustar vida (PG):';
  wrap.append(hpHint);

  const btns = document.createElement('div');
  btns.className = 'left-hp-btns';
  [[-5, '-5'], [-1, '-1'], [1, '+1'], [5, '+5']].forEach(([d, lbl]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = lbl;
    b.setAttribute('aria-label', `${d > 0 ? 'Sumar' : 'Restar'} ${Math.abs(d)} puntos de golpe`);
    b.addEventListener('click', () => adjustHp(c, d, 'Ajuste rápido en mapa'));
    btns.append(b);
  });

  const customBtn = document.createElement('button');
  customBtn.type = 'button';
  customBtn.className = 'left-hp-custom-btn';
  customBtn.textContent = '✎ Otro';
  customBtn.title = 'Elegir daño, curación o valor exacto de PG';
  customBtn.setAttribute('aria-label', 'Elegir valor personalizado de puntos de golpe');
  customBtn.addEventListener('click', () => openHpDialog(c.id));
  btns.append(customBtn);

  const condSel = document.createElement('select');
  condSel.className = 'left-cond-select';
  condSel.setAttribute('aria-label', 'Añadir condición 2024');
  condSel.innerHTML = '<option value="">+ Estado…</option>'
    + CONDITION_NAMES.map(n => `<option value="${n}">${CONDITIONS_2024[n].icon} ${n}</option>`).join('');
  condSel.addEventListener('change', e => {
    if (e.target.value) toggleCondition(c, e.target.value);
    e.target.value = '';
  });
  wrap.append(btns, condSel);

  if ((c.conditions || []).length || c.concentration || c.raging) {
    const condRow = document.createElement('div');
    condRow.className = 'left-conds-row';
    if (c.concentration) {
      const p = document.createElement('span');
      p.className = 'tac-badge warn';
      p.textContent = `◎ ${c.concentration.spell}`;
      condRow.append(p);
    }
    if (c.raging) {
      const p = document.createElement('span');
      p.className = 'tac-badge disadv';
      p.textContent = '🔥 Furia';
      condRow.append(p);
    }
    (c.conditions || []).forEach(cond => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tac-badge';
      b.textContent = `${cond} ×`;
      b.title = CONDITIONS_2024[cond]?.short || 'Clic para quitar estado';
      b.addEventListener('click', () => toggleCondition(c, cond));
      condRow.append(b);
    });
    wrap.append(condRow);
  }
  return wrap;
}
