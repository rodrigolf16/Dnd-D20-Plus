import { signed } from '../../domain/shared/formatters.js';
import { $ } from '../shared/dom.js';
import { isLiveConnected, pwaState } from './pwa-state.js';
import { dispatchMobile3dRoll } from './mobile-dice-sender.js';

export function renderMobileSaveAlert(c) {
  const el = $('#mobileSaveAlert');
  if (!el) return;
  const sp = pwaState.livePayload?.activeSavePrompt || null;
  if (!sp || !c || sp.targetId !== c.id) {
    el.hidden = true;
    el.replaceChildren();
    return;
  }

  el.hidden = false;
  el.replaceChildren();

  const head = document.createElement('div');
  head.className = 'mob-save-head';
  head.innerHTML = `<span class="mob-save-kicker">🛡 TIRADA DE SALVACIÓN · CD ${sp.dc}</span><b></b><small></small>`;
  head.querySelector('b').textContent = `Salvación de ${sp.abilityLabel} (${sp.abilityShort})`;
  head.querySelector('small').textContent = `Tirá 1×d20 ${signed(sp.saveBonus)} en la mesa${sp.sourceName ? ` · ${sp.sourceName}` : ''}`;

  const rollBtn = document.createElement('button');
  rollBtn.type = 'button';
  rollBtn.className = 'btn-virtual-die mob-save-roll-btn';
  rollBtn.textContent = isLiveConnected()
    ? `🎲 Tirar ${sp.abilityShort} (${signed(sp.saveBonus)}) en el TV`
    : `🎲 Tirar ${sp.abilityShort} (${signed(sp.saveBonus)}) en 3D`;
  rollBtn.addEventListener('click', () => {
    const val = 1 + Math.floor(Math.random() * 20);
    dispatchMobile3dRoll({
      characterId: c.id,
      rollKind: 'check',
      dice: [{ sides: 20, count: 1, value: val }],
      modifier: Number(sp.saveBonus) || 0,
      label: `Salv. ${sp.abilityShort} · ${c.name} (CD ${sp.dc})`,
      rollMode: 'normal',
      theme: 'crimson'
    });
  });

  el.append(head, rollBtn);
}
