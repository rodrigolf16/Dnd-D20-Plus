import { rollDice3D } from '../dice3d/dice-tray-overlay.js';
import { isLiveConnected, pwaState } from './pwa-state.js';

export function buildMobile3dRollButtons({ c, w, d20Qty, effectiveMode, dmgInfo }) {
  const row = document.createElement('div');
  row.className = 'mob-3d-row';
  const targetObj = (c.visibleTargets || []).find(t => t.id === pwaState.selectedTargetId) || null;

  const bAtk = document.createElement('button');
  bAtk.type = 'button';
  bAtk.className = 'btn-outline';
  bAtk.textContent = '🎲 Tirar d20 en 3D';
  bAtk.addEventListener('click', () => {
    const dice = Array.from({ length: d20Qty }, () => ({ sides: 20, count: 1, value: 1 + Math.floor(Math.random() * 20) }));
    const spec = {
      characterId: c.id, targetId: targetObj?.id || '', targetName: targetObj?.name || '',
      weaponName: w.name, rollKind: 'attack', dice, modifier: Number(w.attack) || 0,
      label: `${c.name} · ${w.name}`, rollMode: effectiveMode, theme: 'gold'
    };
    if (isLiveConnected()) pwaState.liveClient.sendDiceRoll(spec);
    rollDice3D(spec);
  });

  const bDmg = document.createElement('button');
  bDmg.type = 'button';
  bDmg.className = 'btn-outline';
  bDmg.textContent = '💥 Tirar daño en 3D';
  bDmg.addEventListener('click', () => {
    const dice = [];
    dmgInfo.diceList.forEach(d => {
      for (let i = 0; i < d.count; i += 1) dice.push({ sides: d.sides, count: 1, value: 1 + Math.floor(Math.random() * d.sides) });
    });
    const spec = {
      characterId: c.id, targetId: targetObj?.id || '', targetName: targetObj?.name || '',
      weaponName: w.name, damageType: w.type || '', isCrit: pwaState.critMode, rollKind: 'damage',
      dice: dice.length ? dice : [{ sides: 6, count: 1, value: 1 + Math.floor(Math.random() * 6) }],
      modifier: dmgInfo.flatBonus || 0, label: `Daño · ${w.name}`, theme: pwaState.critMode ? 'crimson' : 'emerald'
    };
    if (isLiveConnected()) pwaState.liveClient.sendDiceRoll(spec);
    rollDice3D(spec);
  });

  row.append(bAtk, bDmg);
  return row;
}
