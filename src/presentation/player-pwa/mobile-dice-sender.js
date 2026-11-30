import { rollDice3D } from '../dice3d/dice-tray-overlay.js';
import { unlockDiceAudio } from '../dice3d/dice-audio.js';
import { showToast } from '../shared/dom.js';
import { isLiveConnected, pwaState } from './pwa-state.js';

function rollDieValue(sides) {
  return 1 + Math.floor(Math.random() * sides);
}

export function dispatchMobile3dRoll(spec) {
  unlockDiceAudio();
  const sent = isLiveConnected() ? pwaState.liveClient.sendDiceRoll(spec) : false;
  rollDice3D(spec);
  if (sent) {
    showToast('🎲 Tirada proyectada en el TV con animación y sonido', '#playerToast', 2400);
  }
}

export function buildMobile3dRollButtons({ c, w, d20Qty, effectiveMode, dmgInfo }) {
  const row = document.createElement('div');
  row.className = 'mob-3d-row';
  const targetObj = (c.visibleTargets || []).find(t => t.id === pwaState.selectedTargetId) || null;
  const tvSuffix = isLiveConnected() ? ' en TV' : ' en 3D';

  const bAtk = document.createElement('button');
  bAtk.type = 'button';
  bAtk.className = 'btn-virtual-die';
  bAtk.textContent = `🎲 Tirar d20${tvSuffix}`;
  bAtk.addEventListener('click', () => {
    const dice = Array.from({ length: d20Qty }, () => ({ sides: 20, count: 1, value: rollDieValue(20) }));
    dispatchMobile3dRoll({
      characterId: c.id, targetId: targetObj?.id || '', targetName: targetObj?.name || '',
      weaponName: w.name, rollKind: 'attack', dice, modifier: Number(w.attack) || 0,
      label: `${c.name} · ${w.name}`, rollMode: effectiveMode, theme: 'gold'
    });
  });

  const bDmg = document.createElement('button');
  bDmg.type = 'button';
  bDmg.className = 'btn-virtual-die';
  bDmg.textContent = `💥 Tirar daño${tvSuffix}`;
  bDmg.addEventListener('click', () => {
    const dice = [];
    dmgInfo.diceList.forEach(d => {
      for (let i = 0; i < d.count; i += 1) dice.push({ sides: d.sides, count: 1, value: rollDieValue(d.sides) });
    });
    dispatchMobile3dRoll({
      characterId: c.id, targetId: targetObj?.id || '', targetName: targetObj?.name || '',
      weaponName: w.name, damageType: w.type || '', isCrit: pwaState.critMode, rollKind: 'damage',
      dice: dice.length ? dice : [{ sides: 6, count: 1, value: rollDieValue(6) }],
      modifier: dmgInfo.flatBonus || 0, label: `Daño · ${w.name}`, theme: pwaState.critMode ? 'crimson' : 'emerald'
    });
  });

  row.append(bAtk, bDmg);
  return row;
}

export function buildSimple3dRollButton({ c, label, rollKind = 'check', diceList = [{ sides: 20, count: 1 }], modifier = 0, rollMode = 'normal', theme = 'gold', btnText }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn-virtual-die';
  const tvSuffix = isLiveConnected() ? ' en TV' : ' en 3D';
  btn.textContent = btnText || `🎲 Tirar${tvSuffix}`;
  btn.addEventListener('click', () => {
    const targetObj = (c.visibleTargets || []).find(t => t.id === pwaState.selectedTargetId) || null;
    const dice = [];
    diceList.forEach(d => {
      for (let i = 0; i < (d.count || 1); i += 1) dice.push({ sides: d.sides, count: 1, value: rollDieValue(d.sides) });
    });
    dispatchMobile3dRoll({
      characterId: c.id, targetId: targetObj?.id || '', targetName: targetObj?.name || '',
      rollKind, dice, modifier: Number(modifier) || 0, label, rollMode, theme
    });
  });
  return btn;
}

export function buildFreeDiceStrip(c) {
  const wrap = document.createElement('div');
  wrap.className = 'free-dice-strip';
  [4, 6, 8, 10, 12, 20, 100].forEach(sides => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `free-die-btn d${sides}`;
    b.textContent = `d${sides}`;
    b.setAttribute('aria-label', `Tirar 1 dado de ${sides} caras en el TV`);
    b.addEventListener('click', () => {
      dispatchMobile3dRoll({
        characterId: c.id, rollKind: 'free',
        dice: [{ sides, count: 1, value: rollDieValue(sides) }],
        modifier: 0, label: `${c.name} · 1×d${sides}`, rollMode: 'normal',
        theme: sides === 20 ? 'gold' : 'arcane'
      });
    });
    wrap.append(b);
  });
  return wrap;
}
