import { formatMeters } from '../../domain/shared/formatters.js';
import { getEffectiveSpeed } from '../../domain/combat/condition-rules.js';
import { isPointVisibleToPlayers } from '../../domain/map/vision-rules.js';
import { $ } from '../shared/dom.js';

function makeEconPill(icon, label, cls) {
  const el = document.createElement('span');
  el.className = `pturn-econ-pill ${cls}`.trim();
  const ico = document.createElement('i');
  ico.setAttribute('aria-hidden', 'true');
  ico.textContent = icon;
  const txt = document.createElement('span');
  txt.textContent = label;
  el.append(ico, txt);
  return el;
}

export function buildActiveTurnEconomy(state, act) {
  const ts = act.turnState || { action: true, bonus: true, reaction: true };
  const maxSpd = getEffectiveSpeed(act, state.round || 1);
  const remMove = act.turnMovement ?? maxSpd;
  const atkLeft = act.turnAttacksRemaining ?? 1;
  const atkMax = act.turnMaxAttacks || 1;
  const actionAvail = ts.action || (act.attackSequenceOpen && atkLeft > 0);
  const actLabel = atkMax > 1 ? `Acción ${atkLeft}/${atkMax}` : 'Acción';

  const grid = document.createElement('div');
  grid.className = 'pturn-econ-grid';
  grid.append(
    makeEconPill('●', actLabel, `econ-act${actionAvail ? '' : ' is-spent'}`),
    makeEconPill('▲', 'Adicional', `econ-bon${ts.bonus ? '' : ' is-spent'}`),
    makeEconPill('✦', 'Reacción', `econ-rea${ts.reaction ? '' : ' is-spent'}`),
    makeEconPill('⌁', `${formatMeters(remMove)}/${formatMeters(maxSpd)} m`, `econ-mov${remMove > 0 ? '' : ' is-spent'}`)
  );
  return grid;
}

export function renderPlayerLiveCallout(state, act, sources) {
  const el = $('#playerLiveCallout');
  if (!el) return;
  const aside = $('#playerTurnsAside');
  if (aside && !aside.hidden) {
    el.hidden = true;
    el.textContent = '';
    return;
  }
  const preview = state?.livePreview || null;
  const actor = preview?.actorId ? state.combatants.find(x => x.id === preview.actorId) : act;
  const actorTok = actor ? state.map?.tokens?.[actor.id] : null;
  const actorSafe = actor && (actor.type !== 'enemy'
    || (!actorTok?.hidden && !actorTok?.staged && isPointVisibleToPlayers(actorTok.x, actorTok.y, state, sources)));

  if (state?.map?.shareWithPlayers === false || !actorSafe || !preview || (!preview.title && !preview.targetName)) {
    el.hidden = true;
    el.textContent = '';
    return;
  }

  const tgt = preview.targetId ? state.combatants.find(x => x.id === preview.targetId) : null;
  const tgtTok = tgt ? state.map?.tokens?.[tgt.id] : null;
  const tgtSafe = !tgt || tgt.type !== 'enemy'
    || (!tgtTok?.hidden && !tgtTok?.staged && isPointVisibleToPlayers(tgtTok.x, tgtTok.y, state, sources));

  const srcIcon = preview.source === 'mobile' ? '📱' : '⚔';
  const targetTxt = tgtSafe && preview.targetName ? ` → 🎯 ${preview.targetName}` : '';
  el.textContent = `${srcIcon} ${actor.name}: ${preview.title || 'Apuntando'}${targetTxt}`;
  el.hidden = false;
}

export function renderPlayerSaveBanner(state, sources) {
  const el = $('#playerSaveBanner');
  if (!el) return;
  const sp = state?.activeSavePrompt || null;
  if (!sp || state?.map?.shareWithPlayers === false) {
    el.hidden = true;
    el.replaceChildren();
    return;
  }
  const tgt = state.combatants.find(x => x.id === sp.targetId);
  const tok = tgt ? state.map?.tokens?.[tgt.id] : null;
  const visible = tgt && (tgt.type !== 'enemy'
    || (!tok?.hidden && !tok?.staged && isPointVisibleToPlayers(tok.x, tok.y, state, sources)));
  if (!visible) {
    el.hidden = true;
    el.replaceChildren();
    return;
  }

  el.hidden = false;
  el.classList.toggle('is-enemy', tgt.type === 'enemy');
  el.replaceChildren();
  const kicker = document.createElement('span');
  kicker.className = 'psave-kicker';
  kicker.textContent = `🛡 TIRADA DE SALVACIÓN · CD ${sp.dc}`;
  const main = document.createElement('strong');
  main.textContent = `${sp.targetName} → ${sp.abilityLabel} (${sp.abilityShort})`;
  el.append(kicker, main);
  if (sp.sourceName) {
    const sub = document.createElement('small');
    sub.textContent = sp.sourceName;
    el.append(sub);
  }
}

export function renderFloatingTurnChip(state, act, lightShortLabel) {
  const chip = $('#playerFloatingTurnChip');
  const aside = $('#playerTurnsAside');
  if (!chip) return;
  const shouldHide = !state || state.map?.shareWithPlayers === false || (aside && !aside.hidden);
  if (shouldHide) {
    chip.hidden = true;
    chip.replaceChildren();
    return;
  }

  const m = state.map || {};
  const isHiddenEnemy = act && act.type === 'enemy' && (!!m.tokens?.[act.id]?.hidden || !!m.tokens?.[act.id]?.staged);
  const turnText = act
    ? (act.type === 'enemy' && isHiddenEnemy ? 'Turno de Adversario' : `Turno de ${act.name}`)
    : 'Encuentro en curso';

  chip.replaceChildren();
  const rnd = document.createElement('span');
  rnd.className = 'pchip-round';
  rnd.textContent = `R${state.round || 1}`;
  const name = document.createElement('strong');
  name.textContent = turnText;
  const light = document.createElement('span');
  light.className = 'pchip-light';
  light.textContent = lightShortLabel;
  chip.append(rnd, name, light);
  chip.hidden = false;
}
