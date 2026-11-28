import { formatMeters } from '../../domain/shared/formatters.js';
import { getGridSizePx, metersToPx } from '../../domain/map/map-scale.js';
import { getWeaponRangeSpec } from '../../domain/combat/attack-rules.js';
import { getSpellRangeSpec } from '../../domain/combat/spell-rules.js';
import { getEffectiveSpeed } from '../../domain/combat/condition-rules.js';
import { computeGridDistanceMeters } from '../../domain/map/distance-tactics.js';
import { isPointVisibleToPlayers } from '../../domain/map/vision-rules.js';
import { $ } from '../shared/dom.js';

export function renderPlayerActiveOverlay(state, act, m, sources) {
  const svg = $('#playerRangeSvg');
  if (!svg) return;
  svg.replaceChildren();
  if (!act || act.type === 'enemy') return;
  const tok = m.tokens?.[act.id];
  if (!tok || tok.hidden || tok.staged) return;
  const ns = 'http://www.w3.org/2000/svg';
  const add = (tag, attrs, txt = '') => {
    const el = document.createElementNS(ns, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    if (txt) el.textContent = txt;
    svg.append(el);
  };

  const gs = getGridSizePx(m);
  add('circle', { cx: tok.x, cy: tok.y, r: Math.max(22, gs * (act.largeFormActive ? 2 : (Number(tok.size) || 1)) * 0.56), class: 'active-turn-aura' });

  const remMove = act.turnMovement ?? getEffectiveSpeed(act, state.round || 1);
  if (remMove > 0) {
    const r = metersToPx(remMove, m);
    add('circle', { cx: tok.x, cy: tok.y, r, class: 'move-range-ring' });
    add('text', { x: tok.x, y: tok.y - r + 14, 'text-anchor': 'middle', class: 'move-range-label' }, `⌁ ${formatMeters(remMove)} m mov.`);
  }

  const prev = state.livePreview?.actorId === act.id ? state.livePreview : null;
  if (!prev) return;
  let primaryM = 0; let longM = 0;
  if (prev.weaponName) {
    const w = (act.weapons || []).find(x => x.name.toLowerCase() === prev.weaponName.toLowerCase());
    if (w) { const s = getWeaponRangeSpec(w); primaryM = s.isMelee && !s.isRanged ? s.reach : (s.normalRange || s.reach); longM = s.longRange || 0; }
  } else if (prev.spellName) {
    primaryM = getSpellRangeSpec(prev.spellName).range || 0;
  }
  if (primaryM > 0) add('circle', { cx: tok.x, cy: tok.y, r: metersToPx(primaryM, m), class: 'range-ring-normal' });
  if (longM > primaryM) add('circle', { cx: tok.x, cy: tok.y, r: metersToPx(longM, m), class: 'range-ring-long' });

  const tgt = prev.targetId ? state.combatants.find(x => x.id === prev.targetId) : null;
  const tgtTok = tgt ? m.tokens?.[tgt.id] : null;
  const tgtVisible = tgt && tgtTok && !tgtTok.hidden && !tgtTok.staged && (tgt.type !== 'enemy' || isPointVisibleToPlayers(tgtTok.x, tgtTok.y, state, sources));
  if (tgtVisible) {
    const dM = computeGridDistanceMeters(tok, act, tgtTok, tgt, m);
    add('line', { x1: tok.x, y1: tok.y, x2: tgtTok.x, y2: tgtTok.y, class: 'target-line-ok' });
    if (dM != null) add('text', { x: (tok.x + tgtTok.x) / 2, y: (tok.y + tgtTok.y) / 2 - 8, 'text-anchor': 'middle', class: 'target-dist-label target-line-ok' }, `${formatMeters(dM)} m`);
  }
}
