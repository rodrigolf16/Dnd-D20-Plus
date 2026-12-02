import { formatMeters, hpClass } from '../../domain/shared/formatters.js';
import { getEffectiveAc } from '../../domain/combat/condition-rules.js';
import { computeGridDistanceMeters } from '../../domain/map/distance-tactics.js';
import { isUmbralInvisible } from '../../domain/map/enemy-vision-rules.js';
import { isPointVisibleToPlayers } from '../../domain/map/vision-rules.js';
import { buildActiveTurnEconomy } from './player-action-bar.js';

function buildLiveActionBanner(c, st, sources) {
  const prev = st?.livePreview;
  if (!prev || prev.actorId !== c.id || (!prev.title && !prev.targetName)) return null;
  const tgt = prev.targetId ? st.combatants.find(x => x.id === prev.targetId) : null;
  const tTok = tgt ? st.map?.tokens?.[tgt.id] : null;
  const tgtVisible = !tgt || tgt.type !== 'enemy'
    || (!tTok?.hidden && !tTok?.staged && isPointVisibleToPlayers(tTok.x, tTok.y, st, sources));
  const aTok = st.map?.tokens?.[c.id];
  const distM = (tgt && tgtVisible && aTok && tTok) ? computeGridDistanceMeters(aTok, c, tTok, tgt, st.map) : null;
  const actionTxt = prev.title && prev.title !== 'Apuntando' && prev.title !== 'Objetivo' ? prev.title : '';
  const targetTxt = tgtVisible && (tgt?.name || prev.targetName) ? `🎯 ${tgt?.name || prev.targetName}` : '';
  const distTxt = distM != null ? `${formatMeters(distM)} m` : '';
  const parts = [actionTxt, targetTxt, distTxt].filter(Boolean);
  if (!parts.length) return null;

  const box = document.createElement('div');
  box.className = 'pturn-live-action';
  box.textContent = `${prev.source === 'mobile' ? '📱' : '⚔'} ${parts.join(' · ')}`;
  return box;
}

function collectPcStatuses(c, st, lights) {
  const effects = [];
  if (st.map?.tokens?.[c.id] && isUmbralInvisible(c, st.map.tokens[c.id], st, lights)) effects.push('👻 Invisible');
  if (c.raging) effects.push('🔥 Furia');
  if (c.concentration?.spell) effects.push(`◎ ${c.concentration.spell}`);
  if (c.largeFormActive) effects.push('⬆ Grande');
  if (c.wildShaped) effects.push('🐺 F. salvaje');
  if (c.exhaustion > 0) effects.push(`Cans.${c.exhaustion}`);
  (c.conditions || []).slice(0, 3).forEach(cond => {
    if (!effects.some(e => e.includes(cond))) effects.push(cond);
  });
  return effects;
}

function buildPcVitalsRow(c, isDown) {
  const hpLine = document.createElement('div');
  hpLine.className = 'pturn-hp-row';
  const hpTrack = document.createElement('div');
  hpTrack.className = 'pturn-hp-track';
  const hpFill = document.createElement('i');
  hpFill.style.width = `${c.maxHp > 0 ? Math.max(0, Math.min(100, (c.hp / c.maxHp) * 100)) : 0}%`;
  const cls = hpClass(c.hp, c.maxHp);
  if (cls) hpFill.className = cls;
  hpTrack.append(hpFill);

  const hpLabel = document.createElement('span');
  hpLabel.className = 'pturn-hp-val';
  hpLabel.textContent = isDown
    ? `0/${c.maxHp} · Caído`
    : `${c.hp}/${c.maxHp}${c.tempHp ? `+${c.tempHp}` : ''}`;

  const acBadge = document.createElement('span');
  acBadge.className = 'pturn-ac-pill';
  acBadge.textContent = `🛡 ${getEffectiveAc(c)}`;

  hpLine.append(hpTrack, hpLabel, acBadge);
  return hpLine;
}

export function buildTurnCard(c, idx, st, ordered, lights, sources = []) {
  const isEnemy = c.type === 'enemy';
  const isCurrent = c.id === st.activeTurnId;
  const isNext = (idx === 1 && ordered[0]?.id === st.activeTurnId) || (idx === 0 && !isCurrent);
  const isDown = !!(c.defeated || c.hp <= 0);

  const card = document.createElement('div');
  card.className = 'pturn-card';
  if (isCurrent) card.classList.add('is-current');
  else if (isNext) card.classList.add('is-next');
  if (isEnemy) card.classList.add('is-enemy');
  if (isDown) card.classList.add('is-down');

  const mainRow = document.createElement('div');
  mainRow.className = 'pturn-main-row';

  const avatar = document.createElement('div');
  avatar.className = 'pturn-avatar';
  if (c.avatar) {
    const img = document.createElement('img');
    img.src = c.avatar;
    img.alt = '';
    img.onerror = () => { img.remove(); avatar.textContent = isEnemy ? '⚔' : c.name.slice(0, 1).toUpperCase(); };
    avatar.append(img);
  } else {
    avatar.textContent = isEnemy ? '⚔' : c.name.slice(0, 1).toUpperCase();
  }

  const body = document.createElement('div');
  body.className = 'pturn-body';
  const topRow = document.createElement('div');
  topRow.className = 'pturn-top';
  const nameEl = document.createElement('b');
  nameEl.textContent = c.name;
  const badge = document.createElement('span');
  badge.className = 'pturn-badge';
  if (isCurrent) { badge.classList.add('now'); badge.textContent = 'AHORA'; }
  else if (isNext) { badge.classList.add('next'); badge.textContent = 'SIGUIENTE'; }
  else badge.textContent = `#${idx + 1}`;
  topRow.append(nameEl, badge);
  body.append(topRow);

  if (!isEnemy) {
    body.append(buildPcVitalsRow(c, isDown));
    const effects = collectPcStatuses(c, st, lights);
    if (effects.length) {
      const fxRow = document.createElement('div');
      fxRow.className = 'pturn-fx-chips';
      effects.slice(0, 4).forEach(txt => {
        const chip = document.createElement('span');
        chip.className = 'pturn-fx-chip';
        chip.textContent = txt;
        fxRow.append(chip);
      });
      body.append(fxRow);
    }
  } else {
    const sub = document.createElement('span');
    sub.className = 'pturn-enemy-sub';
    sub.textContent = isDown ? 'Adversario · Fuera de combate' : 'Adversario';
    body.append(sub);
  }

  mainRow.append(avatar, body);
  card.append(mainRow);

  const liveCue = buildLiveActionBanner(c, st, sources);
  if (liveCue) card.append(liveCue);

  if (isCurrent && !isEnemy && !isDown) {
    card.append(buildActiveTurnEconomy(st, c));
  }
  return card;
}
