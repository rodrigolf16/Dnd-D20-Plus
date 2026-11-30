import { formatMeters, hpClass, signed } from '../../domain/shared/formatters.js';
import { getAbilityMod, getLevel, getPerception } from '../../domain/combat/combatant-stats.js';
import { getEffectiveAc } from '../../domain/combat/condition-rules.js';
import { hasMellarAccess } from '../../domain/combat/combatant-features.js';
import { getState, isViewingActiveTurn, viewed } from '../../application/store/encounter-store.js';
import { $, $$ } from '../shared/dom.js';
import { renderConditionBadges } from './turn-status-renderer.js';

export function renderResourcesOnly(c) {
  const ts = c.turnState;
  $$('.resource').forEach(el => {
    const key = el.dataset.resource;
    if (!key) return;
    const available = key === 'movement' ? c.turnMovement > 0 : !!ts[key];
    el.classList.toggle('used', !available);
    const small = el.querySelector('small');
    if (key === 'movement') {
      small.textContent = c.turnMovement > 0
        ? `${formatMeters(c.turnMovement)}/${formatMeters(c.speed || 0)} m`
        : '0 m';
    } else if (key === 'action') {
      if (ts.action) small.textContent = c.turnMaxAttacks > 1 ? `Libre (${c.turnAttacksRemaining} atq.)` : 'Libre';
      else if (c.attackSequenceOpen && (c.turnAttacksRemaining > 0 || (hasMellarAccess(c) && c.turnBaseAttackMade && !c.turnNickUsed))) {
        small.textContent = `En curso (${c.turnAttacksRemaining})`;
      } else {
        small.textContent = 'Gastada';
      }
    } else if (key === 'bonus') {
      small.textContent = ts.bonus ? 'Libre' : 'Gastada';
    } else if (key === 'reaction') {
      small.textContent = ts.reaction ? 'Lista' : 'Gastada';
    }
    const mark = el.querySelector('i');
    if (mark) mark.textContent = available ? '' : '✓';
  });
}

export function renderCharacter(onRenderActions) {
  const c = viewed();
  if (!c) return;

  const lvl = getLevel(c);
  const ppVal = 10 + (getPerception(c) || 0);
  const effAc = getEffectiveAc(c);

  const kicker = $('#turnKicker');
  if (kicker) kicker.textContent = isViewingActiveTurn() ? 'TURNO ACTUAL' : 'INSPECCIONANDO FICHA';

  const heading = $('#characterHeading');
  if (heading) {
    heading.replaceChildren(document.createTextNode(`${c.name} `));
    const tag = document.createElement('span');
    tag.className = 'level-tag';
    tag.textContent = c.type === 'enemy' ? 'ADVERSARIO' : `NV. ${lvl}`;
    heading.append(tag);
  }

  const portraitBox = $('#charPortraitBox');
  const portraitImg = $('#charPortraitImg');
  const rune = $('#charRune');
  if (portraitBox && portraitImg && rune) {
    portraitBox.classList.toggle('enemy-portrait', c.type === 'enemy');
    if (c.avatar) {
      portraitImg.src = c.avatar;
      portraitImg.alt = `Retrato de ${c.name}`;
      portraitImg.hidden = false;
      rune.hidden = true;
      portraitImg.onerror = () => { portraitImg.hidden = true; rune.hidden = false; };
    } else {
      portraitImg.hidden = true;
      rune.hidden = false;
      rune.textContent = c.type === 'enemy' ? '⚔' : '✳';
    }
  }
  const levelBadge = $('#portraitLevel');
  if (levelBadge) levelBadge.textContent = c.type === 'enemy' ? 'PNJ' : `NV ${String(lvl).padStart(2, '0')}`;

  const metaEl = $('#charCardMeta');
  if (metaEl) metaEl.textContent = `${c.species || 'Criatura'} · ${c.className || 'Sin clase'}${c.owner ? ` · ${c.owner}` : ''}`;

  const hpText = $('#hpText');
  if (hpText) hpText.innerHTML = `${c.hp} <small>/ ${c.maxHp}${c.tempHp ? ` (+${c.tempHp}T)` : ''}</small>`;
  const hpPct = c.maxHp > 0 ? Math.max(0, Math.min(100, (c.hp / c.maxHp) * 100)) : 0;
  const hpBar = $('#hpBar');
  if (hpBar) {
    hpBar.style.width = `${hpPct}%`;
    hpBar.className = hpClass(c.hp, c.maxHp);
  }

  if ($('#statAc')) $('#statAc').textContent = effAc ?? '—';
  if ($('#statMove')) $('#statMove').textContent = `${formatMeters(c.turnMovement)} m`;
  if ($('#statInit')) $('#statInit').textContent = signed(c.initiative || 0);
  if ($('#statPerc')) {
    $('#statPerc').textContent = `PP ${ppVal}`;
    $('#statPerc').title = `Percepción pasiva ${ppVal} (bono ${signed(getPerception(c))})`;
  }
  if ($('#resourceSummary')) {
    $('#resourceSummary').textContent = `${formatMeters(c.turnMovement)}/${formatMeters(c.speed || 0)} m`;
  }
  const compactSum = $('#encCompactActorSummary');
  if (compactSum) {
    const r = getState().round || 1;
    compactSum.textContent = `R${r} · ${isViewingActiveTurn() ? '▶' : '👁'} ${c.name} · ${c.hp}/${c.maxHp} PG · CA ${effAc} · PP ${ppVal}`;
  }

  const abilityRow = $('#abilityRow');
  if (abilityRow) {
    abilityRow.replaceChildren();
    const names = { Fue: 'FUE', Des: 'DES', Con: 'CON', Int: 'INT', Sab: 'SAB', Car: 'CAR' };
    Object.entries(c.stats || {}).forEach(([key, value]) => {
      const raw = String(value);
      const score = Number(raw.match(/\d+/)?.[0]);
      const mod = getAbilityMod(c, key);
      const box = document.createElement('span');
      box.innerHTML = '<small></small><b></b><i></i>';
      box.querySelector('small').textContent = names[key] || key;
      box.querySelector('b').textContent = Number.isFinite(score) ? String(score) : raw;
      box.querySelector('i').textContent = signed(mod);
      abilityRow.append(box);
    });
  }

  renderConditionBadges(c);
  renderResourcesOnly(c);
  if (onRenderActions) onRenderActions(c);
}
