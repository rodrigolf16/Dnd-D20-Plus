import { getFrenzyDiceCount, getRageDamageBonus, getSneakDiceCount, hasFeature, hasFiresBurn, hasHuntersMark } from '../../domain/combat/combatant-features.js';
import { $ } from '../shared/dom.js';
import { pwaState } from './pwa-state.js';

export function renderClassModsForAttack(c, onRerender) {
  const modBar = $('#classModsBar');
  modBar.replaceChildren();
  const defs = [];
  if (hasHuntersMark(c)) defs.push({ key: 'huntersMark', label: '◎ Marca (+1d6)' });
  if (hasFeature(c, /emboscador pavoroso/i)) defs.push({ key: 'dreadfulStrike', label: '🌑 Emboscador (+2d6)' });
  if (hasFeature(c, /^furia$/i)) defs.push({ key: 'rage', label: `🔥 Furia (+${getRageDamageBonus(c)})` });
  if (hasFeature(c, /ataque temerario/i)) defs.push({ key: 'reckless', label: '⚡ Temerario' });
  if (hasFeature(c, /frenes[ií]/i)) defs.push({ key: 'frenzy', label: `💢 Frenesí (+${getFrenzyDiceCount(c)}d6)` });
  if (hasFiresBurn(c)) defs.push({ key: 'firesBurn', label: '🔥 Fuego (+1d10)' });
  if (hasFeature(c, /ataque furtivo/i)) defs.push({ key: 'sneakAttack', label: `🗡 Furtivo (+${getSneakDiceCount(c)}d6)` });
  if (hasFeature(c, /punter[ií]a certera/i)) defs.push({ key: 'steadyAim', label: '🎯 Puntería' });

  modBar.hidden = defs.length === 0;
  defs.forEach(def => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `mod-pill${pwaState.classMods[def.key] ? ' active' : ''}`;
    b.setAttribute('aria-pressed', pwaState.classMods[def.key] ? 'true' : 'false');
    b.textContent = def.label;
    b.addEventListener('click', () => {
      pwaState.classMods[def.key] = !pwaState.classMods[def.key];
      if ((def.key === 'reckless' || def.key === 'steadyAim') && pwaState.classMods[def.key]) pwaState.rollMode = 'advantage';
      if (def.key === 'frenzy' && pwaState.classMods.frenzy) {
        pwaState.classMods.rage = true;
        pwaState.classMods.reckless = true;
        pwaState.rollMode = 'advantage';
      }
      onRerender();
    });
    modBar.append(b);
  });
}
