import { formatMeters, signed } from '../../domain/shared/formatters.js';
import { getAbilityMod, getLevel, getSkillBonus } from '../../domain/combat/combatant-stats.js';
import { $, showToast } from '../shared/dom.js';
import { isLiveConnected, pwaState } from './pwa-state.js';
import { renderMobileSaveAlert } from './save-alert-renderer.js';

function renderResourceChip(sel, available) {
  const el = $(sel);
  if (!el) return;
  el.classList.toggle('used', !available);
  el.setAttribute('aria-pressed', available ? 'true' : 'false');
  el.setAttribute('aria-disabled', 'false');
  el.title = available ? 'Disponible — tocá para marcar como usada' : 'Gastada — tocá para restaurar';
  const mark = el.querySelector('.res-mark');
  if (mark) mark.textContent = available ? '✓' : '✕';
}

function buildConditionBadges(c, res) {
  const badges = [];
  if (c.hp <= 0) {
    const ds = c.deathSaves || { successes: 0, failures: 0, stable: false };
    badges.push({ text: `☠ 0 PG · Salv. Muerte: ${ds.successes}✓ / ${ds.failures}✕${ds.stable ? ' (Estable)' : ''}`, cls: 'rage' });
  }
  if (c.heroicInspiration) badges.push({ text: '★ Inspiración Heroica', cls: 'conc' });
  if (c.exhaustion > 0) badges.push({ text: `😮‍💨 Cansancio Nv.${c.exhaustion} (-${c.exhaustion * 2} d20)`, cls: 'rage' });
  if (c.raging) badges.push({ text: '🔥 En Furia (sin conjuros)', cls: 'rage' });
  if (c.largeFormActive) badges.push({ text: '⬆ Forma grande (2×2)', cls: 'conc' });
  if (c.wildShaped) badges.push({ text: '🐺 Forma salvaje', cls: 'conc' });
  if (c.markedTargetName) badges.push({ text: `◎ Marca: ${c.markedTargetName}`, cls: '' });
  if (c.concentration?.spell) badges.push({ text: `✦ Conc.: ${c.concentration.spell}`, cls: 'conc' });
  if (c.steadyAimActive) badges.push({ text: '🎯 Puntería certera', cls: '' });
  if (res.spellSlotSpent) badges.push({ text: '✧ Espacio 1/turno usado (solo trucos)', cls: 'conc' });
  (c.conditions || []).forEach(cond => badges.push({ text: cond, cls: '' }));
  return badges;
}

export function renderPlayerHeaderAndVitals(c, res) {
  $('#topCharName').textContent = c.name;
  $('#topCharSub').textContent = `${c.className || 'Aventurero'} · Nv. ${getLevel(c)}`;
  const topImg = $('#topAvatarImg');
  const topFb = $('#topAvatarFallback');
  if (c.avatar) {
    topImg.src = c.avatar;
    topImg.alt = c.name;
    topImg.hidden = false;
    topFb.hidden = true;
    topImg.onerror = () => {
      topImg.hidden = true;
      topFb.hidden = false;
      topFb.textContent = c.name.slice(0, 1).toUpperCase();
    };
  } else {
    topImg.hidden = true;
    topFb.hidden = false;
    topFb.textContent = c.name.slice(0, 1).toUpperCase();
  }

  const turnBanner = $('#turnBanner');
  const turnSub = $('#turnBannerSub');
  const payload = pwaState.livePayload;
  if (payload && payload.activeTurnId) {
    const isMine = payload.activeTurnId === c.id;
    const showTopBanner = isMine || !!payload.paused;
    turnBanner.hidden = !showTopBanner;
    turnBanner.classList.toggle('is-my-turn', isMine && !payload.paused);
    $('#turnBannerBadge').textContent = `RONDA ${payload.round || 1}`;
    $('#turnBannerTitle').textContent = payload.paused
      ? '⏸ Encuentro en pausa'
      : '⚔ ¡Es tu turno!';
    turnSub.hidden = !payload.paused;
    turnSub.textContent = payload.paused ? 'El DM está preparando la escena.' : '';

    const turnKey = `${payload.round}:${payload.activeTurnId}`;
    if (isMine && turnKey !== pwaState.lastNotifiedTurnKey && isLiveConnected()) {
      pwaState.lastNotifiedTurnKey = turnKey;
      if (navigator.vibrate) {
        try { navigator.vibrate([120, 60, 120]); } catch {}
      }
      showToast('⚔ ¡Es tu turno!', '#playerToast', 2800);
    }
  } else {
    turnBanner.hidden = true;
  }

  const tempTag = c.tempHp > 0 ? ` <span class="temp-hp-chip">+${c.tempHp}T</span>` : '';
  $('#pHpText').innerHTML = `${c.hp} <small>/ ${c.maxHp}</small>${tempTag}`;
  const pct = c.maxHp > 0 ? Math.max(0, Math.min(100, (c.hp / c.maxHp) * 100)) : 0;
  const hpBar = $('#pHpBar');
  hpBar.style.width = `${pct}%`;
  hpBar.className = 'hp-fill' + (pct <= 25 ? ' hp-low' : pct <= 55 ? ' hp-mid' : '');

  const acEl = $('#pStatAc');
  if (acEl) acEl.textContent = c.ac ?? '—';
  const spdEl = $('#pStatSpeed');
  if (spdEl) spdEl.textContent = `${formatMeters(c.speed || 9, true)} m`;
  const initEl = $('#pStatInit');
  if (initEl) initEl.textContent = signed(c.initiative || 0);
  const ppEl = $('#pStatPp');
  if (ppEl) {
    const perc = getSkillBonus(c, 'Percepción') ?? c.perception ?? getAbilityMod(c, 'Sab');
    ppEl.textContent = String(10 + (Number(perc) || 0));
  }

  const condWrap = $('#pConditionPills');
  condWrap.replaceChildren();
  const badges = buildConditionBadges(c, res);
  condWrap.hidden = badges.length === 0;
  badges.forEach(b => {
    const s = document.createElement('span');
    s.className = `status-tag ${b.cls}`.trim();
    s.textContent = b.text;
    condWrap.append(s);
  });

  renderMobileSaveAlert(c);

  const resBar = $('#resourcesBar');
  if (resBar) {
    resBar.classList.toggle('is-synced', false);
    resBar.classList.toggle('has-local-reset', !res.synced);
  }
  const actAvail = res.action || (res.attackSequenceOpen && res.attacksRemaining > 0);
  renderResourceChip('#resAction', actAvail);
  const actSpan = $('#resAction span');
  if (actSpan) actSpan.textContent = res.maxAttacks > 1 ? `Acción ${res.attacksRemaining}/${res.maxAttacks}` : 'Acción';
  renderResourceChip('#resBonus', res.bonus);
  renderResourceChip('#resMovement', res.movement);
  renderResourceChip('#resReaction', res.reaction);
  $('#resMoveLabel').textContent = `${formatMeters(res.movementMeters, true)} m`;
  $('#resetLocalTurnBtn').hidden = res.synced;

  const hasSpells = Array.isArray(c.spells?.names) && c.spells.names.length > 0;
  $('#spellsNavLabel').textContent = hasSpells ? 'Conjuros' : 'Usos';
}
