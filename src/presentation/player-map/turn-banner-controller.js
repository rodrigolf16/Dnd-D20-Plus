import { isPointVisibleToPlayers } from '../../domain/map/vision-rules.js';
import { $ } from '../shared/dom.js';

let lastAnnouncedKey = null;
let hideTimer = null;

function isEnemyVisible(c, state, sources) {
  if (c.type !== 'enemy') return true;
  const tok = state.map?.tokens?.[c.id];
  if (!tok || tok.hidden || tok.staged) return false;
  return isPointVisibleToPlayers(tok.x, tok.y, state, sources);
}

function findNextVisibleName(state, act, sources) {
  const list = Array.isArray(state.combatants) ? state.combatants : [];
  const start = list.findIndex(c => c.id === act.id);
  if (start < 0 || list.length < 2) return '';
  for (let step = 1; step < list.length; step += 1) {
    const cand = list[(start + step) % list.length];
    if (state.skipDefeated !== false && (cand.defeated || cand.hp <= 0)) continue;
    if (isEnemyVisible(cand, state, sources)) return cand.name;
  }
  return '';
}

export function hideTurnAnnouncement() {
  clearTimeout(hideTimer);
  const el = $('#playerTurnToast');
  if (!el) return;
  el.classList.remove('is-visible');
  el.hidden = true;
}

export function announceTurnIfChanged(state, act, sources) {
  const el = $('#playerTurnToast');
  if (!el || !state || !act || state.map?.shareWithPlayers === false) {
    hideTurnAnnouncement();
    return;
  }

  const key = `${state.round || 1}:${act.id}`;
  if (lastAnnouncedKey === null) {
    lastAnnouncedKey = key;
    return;
  }
  if (lastAnnouncedKey === key) return;
  lastAnnouncedKey = key;

  const isEnemy = act.type === 'enemy';
  const enemyVisible = isEnemyVisible(act, state, sources);
  const title = isEnemy && !enemyVisible ? 'Turno de Adversario' : `Turno de ${act.name}`;
  const nextName = findNextVisibleName(state, act, sources);

  el.className = `player-turn-toast${isEnemy ? ' is-enemy' : ''}`;
  el.replaceChildren();

  const av = document.createElement('div');
  av.className = 'pttoast-avatar';
  if ((!isEnemy || enemyVisible) && act.avatar) {
    const img = document.createElement('img');
    img.src = act.avatar;
    img.alt = '';
    img.onerror = () => { img.remove(); av.textContent = isEnemy ? '⚔' : act.name.slice(0, 1).toUpperCase(); };
    av.append(img);
  } else {
    av.textContent = isEnemy ? '⚔' : act.name.slice(0, 1).toUpperCase();
  }

  const text = document.createElement('div');
  text.className = 'pttoast-text';
  const kicker = document.createElement('span');
  kicker.className = 'pttoast-kicker';
  kicker.textContent = `RONDA ${state.round || 1} · TURNO ACTUAL`;
  const heading = document.createElement('strong');
  heading.textContent = title;
  text.append(kicker, heading);
  if (nextName) {
    const nextEl = document.createElement('small');
    nextEl.textContent = `Siguiente: ${nextName}`;
    text.append(nextEl);
  }

  el.append(av, text);
  el.hidden = false;
  requestAnimationFrame(() => el.classList.add('is-visible'));

  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    el.classList.remove('is-visible');
    hideTimer = setTimeout(() => { el.hidden = true; }, 260);
  }, 2800);
}
