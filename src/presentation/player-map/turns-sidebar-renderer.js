import { isPointVisibleToPlayers } from '../../domain/map/vision-rules.js';
import { collectRealLightSources } from '../../domain/map/enemy-vision-rules.js';
import { $ } from '../shared/dom.js';
import { buildTurnCard } from './turn-card-builder.js';

export const LIGHT_LABELS = {
  day: '☀ Día · Visión plena',
  dim: '⛅ Luz tenue · Penumbra',
  night: '🌙 Noche · Oscuridad parcial',
  darkness: '🌑 Oscuridad total · Mazmorra'
};

export const LIGHT_SHORT = {
  day: '☀ Día',
  dim: '⛅ Penumbra',
  night: '🌙 Noche',
  darkness: '🌑 Oscuridad'
};

export function updateTurnsPanelVisibility(state, turnsMode, userMovedCamera, onRefit, refit = true) {
  const aside = $('#playerTurnsAside');
  const ws = $('#playerWorkspace');
  const btn = $('#pToggleTurnsBtn');
  if (!aside || !ws) return;

  let shouldShow = false;
  if (turnsMode === 'show') {
    shouldShow = true;
  } else if (turnsMode === 'hide') {
    shouldShow = false;
  } else {
    const W = ws.clientWidth || window.innerWidth;
    const H = ws.clientHeight || window.innerHeight;
    if (W >= 820 && H > 0) {
      const m = state?.map;
      if (!m || !m.bgImage) {
        shouldShow = true;
      } else {
        const mapRatio = (m.width || 1280) / Math.max(1, m.height || 840);
        shouldShow = (W - H * mapRatio) >= 140;
      }
    }
  }

  const changed = aside.hidden === shouldShow;
  aside.hidden = !shouldShow;

  if (btn) {
    const labelMap = {
      auto: shouldShow ? '☰ Turnos: Auto (ON)' : '☰ Turnos: Auto',
      show: '☰ Turnos: Fijo',
      hide: '☰ Turnos: Oculto'
    };
    btn.textContent = labelMap[turnsMode] || '☰ Turnos';
    btn.classList.toggle('active-toggle', shouldShow);
  }

  if (changed && refit && !userMovedCamera && onRefit) {
    requestAnimationFrame(() => onRefit());
  }
}

export function renderUpcomingTurns(st, sources) {
  const list = $('#playerTurnsList');
  if (!list || !st || !Array.isArray(st.combatants)) return;

  const m = st.map || {};
  const light = m.lighting || 'day';
  if ($('#asideRoundBadge')) $('#asideRoundBadge').textContent = `RONDA ${st.round || 1}`;
  if ($('#asideLightFooter')) $('#asideLightFooter').textContent = LIGHT_LABELS[light] || LIGHT_LABELS.day;

  const visibleCombatants = st.combatants.filter(c => {
    if (c.type !== 'enemy') return true;
    const tok = m.tokens?.[c.id];
    if (tok?.hidden || tok?.staged) return false;
    if (tok && !isPointVisibleToPlayers(tok.x, tok.y, st, sources)) return false;
    if (st.skipDefeated !== false && (c.defeated || c.hp <= 0)) return false;
    return true;
  });

  list.replaceChildren();
  if (!visibleCombatants.length) {
    const empty = document.createElement('div');
    empty.className = 'pturn-empty';
    empty.textContent = 'Sin combatientes visibles todavía.';
    list.append(empty);
    return;
  }

  let startIdx = visibleCombatants.findIndex(c => c.id === st.activeTurnId);
  if (startIdx < 0) {
    const rawIdx = st.combatants.findIndex(c => c.id === st.activeTurnId);
    if (rawIdx >= 0) {
      for (let step = 1; step <= st.combatants.length; step += 1) {
        const cand = st.combatants[(rawIdx + step) % st.combatants.length];
        const found = visibleCombatants.findIndex(v => v.id === cand.id);
        if (found >= 0) { startIdx = found; break; }
      }
    }
    if (startIdx < 0) startIdx = 0;
  }

  const lights = collectRealLightSources(st);
  const ordered = [...visibleCombatants.slice(startIdx), ...visibleCombatants.slice(0, startIdx)];
  ordered.forEach((c, idx) => list.append(buildTurnCard(c, idx, st, ordered, lights, sources)));
}
