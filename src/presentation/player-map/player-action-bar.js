import { formatMeters, hpClass, signed } from '../../domain/shared/formatters.js';
import { formatWeaponRangeLabel } from '../../domain/combat/attack-rules.js';
import { getUniversalClassActions } from '../../domain/combat/class-capabilities.js';
import { getEffectiveAc, getEffectiveSpeed } from '../../domain/combat/condition-rules.js';
import { hasFeature, hasHuntersMark, hasLargeForm } from '../../domain/combat/combatant-features.js';
import { getSpellMeta } from '../../domain/combat/spell-rules.js';
import { isPointVisibleToPlayers } from '../../domain/map/vision-rules.js';
import { collectRealLightSources, isUmbralInvisible } from '../../domain/map/enemy-vision-rules.js';
import { $ } from '../shared/dom.js';

function makeOrb(icon, label, cls = '') {
  const s = document.createElement('div');
  s.className = `pm-orb ${cls}`.trim();
  s.innerHTML = `<i></i><span></span>`;
  s.querySelector('i').textContent = icon;
  s.querySelector('span').textContent = label;
  return s;
}

function makeCard(icon, title, sub, kindCls = 'weapon', active = false, spent = false) {
  const el = document.createElement('div');
  el.className = `pm-card kind-${kindCls}${active ? ' active' : ''}${spent ? ' spent' : ''}`;
  el.innerHTML = `<div class="pm-card-head"><span class="pm-card-ico"></span><b></b></div><small></small>`;
  el.querySelector('.pm-card-ico').textContent = icon;
  el.querySelector('b').textContent = title;
  el.querySelector('small').textContent = sub;
  return el;
}

function makeDeckGroup(label, cards) {
  const grp = document.createElement('div');
  grp.className = 'pm-deck-group';
  const kicker = document.createElement('span');
  kicker.className = 'pm-deck-kicker';
  kicker.textContent = label;
  const row = document.createElement('div');
  row.className = 'pm-deck-row';
  cards.forEach(c => row.append(c));
  grp.append(kicker, row);
  return grp;
}

export function renderPlayerActionBar(state, act, sources) {
  const bar = $('#playerActionBar');
  if (!bar) return;
  if (state.map?.shareWithPlayers === false || !act || act.type === 'enemy') {
    bar.hidden = true;
    bar.replaceChildren();
    return;
  }

  bar.hidden = false;
  bar.replaceChildren();

  const ts = act.turnState || { action: true, bonus: true, reaction: true };
  const maxSpd = getEffectiveSpeed(act, state.round || 1);
  const remMove = act.turnMovement ?? maxSpd;
  const atkLeft = act.turnAttacksRemaining ?? 1;
  const actionAvail = ts.action || (act.attackSequenceOpen && atkLeft > 0);
  const preview = state.livePreview && state.livePreview.actorId === act.id ? state.livePreview : null;

  // 1. Left Zone: Active Character Medallion + Vitals + Status
  const actorCol = document.createElement('div');
  actorCol.className = 'pm-dock-actor';

  const portrait = document.createElement('div');
  portrait.className = 'pm-portrait-ring';
  if (act.avatar) {
    const img = document.createElement('img');
    img.src = act.avatar; img.alt = act.name;
    portrait.append(img);
  } else {
    portrait.textContent = act.name.slice(0, 1).toUpperCase();
  }
  const acShield = document.createElement('span');
  acShield.className = 'pm-ac-shield';
  acShield.textContent = `🛡${getEffectiveAc(act)}`;
  portrait.append(acShield);

  const pct = act.maxHp > 0 ? Math.max(0, Math.min(100, (act.hp / act.maxHp) * 100)) : 0;
  const info = document.createElement('div');
  info.className = 'pm-actor-info';
  info.innerHTML = `<div class="pm-actor-name"><b></b><small></small></div><div class="pm-hp-line"><span class="pm-hp-num"></span><div class="pm-hp-track"><i class="${hpClass(act.hp, act.maxHp)}" style="width:${pct}%"></i></div></div><div class="pm-status-row"></div>`;
  info.querySelector('.pm-actor-name b').textContent = act.name;
  info.querySelector('.pm-actor-name small').textContent = act.className || 'Aventurero';
  info.querySelector('.pm-hp-num').textContent = `♥ ${act.hp}/${act.maxHp}${act.tempHp ? ` +${act.tempHp}T` : ''}`;

  const statusRow = info.querySelector('.pm-status-row');
  const statuses = [];
  const lights = collectRealLightSources(state);
  if (state.map && isUmbralInvisible(act, state.map.tokens?.[act.id], state, lights)) statuses.push('👻 Invisible');
  if (act.raging) statuses.push('🔥 Furia');
  if (act.concentration?.spell) statuses.push(`◎ ${act.concentration.spell}`);
  if (act.largeFormActive) statuses.push('⬆ Grande 2×2');
  if (act.wildShaped) statuses.push('🐺 Forma salvaje');
  if (act.exhaustion > 0) statuses.push(`Cans.${act.exhaustion}`);
  (act.conditions || []).forEach(cond => { if (!statuses.some(s => s.includes(cond))) statuses.push(cond); });
  (statuses.length ? statuses.slice(0, 3) : ['✓ Sin estados']).forEach(st => {
    const sp = document.createElement('span');
    sp.className = `pm-st-chip${statuses.length ? '' : ' clean'}`;
    sp.textContent = st;
    statusRow.append(sp);
  });
  actorCol.append(portrait, info);

  // 2. Center Zone: Grouped Action Deck (Equipped Weapons · Class/Bonus · Spells)
  const deckCol = document.createElement('div');
  deckCol.className = 'pm-dock-deck';

  if (preview && (preview.title || preview.targetName)) {
    const tgt = preview.targetId ? state.combatants.find(x => x.id === preview.targetId) : null;
    const tgtTok = tgt ? state.map?.tokens?.[tgt.id] : null;
    const tgtSafe = !tgt || tgt.type !== 'enemy' || (!tgtTok?.hidden && !tgtTok?.staged && isPointVisibleToPlayers(tgtTok.x, tgtTok.y, state, sources));
    const pBanner = document.createElement('div');
    pBanner.className = 'pm-live-callout';
    pBanner.textContent = `${preview.source === 'mobile' ? '📱' : '⚔'} ${preview.title || 'Apuntando'}${tgtSafe && preview.targetName ? ` → 🎯 ${preview.targetName}` : ''}`;
    deckCol.append(pBanner);
  }

  const groupsRow = document.createElement('div');
  groupsRow.className = 'pm-deck-groups';

  const atkWeapons = (act.weapons || []).filter(w => !w.consumable && w.attack != null);
  const eqExplicit = atkWeapons.filter(w => w.equipped === true);
  const shownWeapons = eqExplicit.length ? eqExplicit : atkWeapons.slice(0, Math.min(2, atkWeapons.length));
  if (shownWeapons.length) {
    const wCards = shownWeapons.map(w => {
      const isSel = preview?.weaponName && preview.weaponName.toLowerCase() === w.name.toLowerCase();
      return makeCard(w.range ? '🏹' : '⚔', `${w.name} ${signed(w.attack)}`, `${w.damage} · ${formatWeaponRangeLabel(w)}${w.mastery ? ` · ★${w.mastery}` : ''}`, 'weapon', Boolean(isSel), !actionAvail);
    });
    groupsRow.append(makeDeckGroup('✋ EN MANO · ATAQUES', wCards));
  }

  const bonusCards = [];
  if (hasFeature(act, /^furia$/i)) bonusCards.push(makeCard('🔥', act.raging ? 'Furia activa' : 'Furia', 'Adicional', 'bonus', act.raging, !act.raging && !ts.bonus));
  if (hasLargeForm(act)) bonusCards.push(makeCard('⬆', 'Forma grande', 'Adic. · 2×2', 'bonus', act.largeFormActive, !act.largeFormActive && !ts.bonus));
  if (hasFeature(act, /^forma salvaje$/i)) bonusCards.push(makeCard('🐺', 'Forma salvaje', 'Adic. · Luna', 'bonus', act.wildShaped, !act.wildShaped && !ts.bonus));
  if (hasHuntersMark(act)) bonusCards.push(makeCard('◎', 'Marca cazador', 'Adic. · +1d6', 'bonus', Boolean(act.markedTargetId), !ts.bonus));
  if (hasFeature(act, /acción astuta/i)) bonusCards.push(makeCard('⚡', 'Acción astuta', 'Adicional', 'bonus', false, !ts.bonus));
  if (hasFeature(act, /puntería certera/i)) bonusCards.push(makeCard('🎯', 'Puntería certera', 'Adic. · Ventaja', 'bonus', act.steadyAimActive, !ts.bonus || act.turnMoved));
  getUniversalClassActions(act).slice(0, 3).forEach(u => {
    const spent = (u.cost === 'bonus' && !ts.bonus) || (u.cost === 'action' && !ts.action);
    bonusCards.push(makeCard(u.icon, u.name, u.cost === 'free' ? 'Gratis' : u.cost === 'bonus' ? 'Adicional' : 'Acción', 'bonus', false, spent));
  });
  if (bonusCards.length) groupsRow.append(makeDeckGroup('★ CLASE / ADICIONAL', bonusCards));

  const spellNames = (act.spells?.names || []).slice(0, 4);
  if (spellNames.length) {
    const sCards = spellNames.map(sp => {
      const meta = getSpellMeta(sp);
      const isSel = preview?.spellName && preview.spellName.toLowerCase() === sp.toLowerCase();
      return makeCard('✧', sp, `${meta.level === 0 ? 'Truco' : `Nv.${meta.level}`}${meta.range ? ` · ${meta.range}m` : ''}`, 'spell', Boolean(isSel), meta.level > 0 && act.turnSpellSlotSpent);
    });
    groupsRow.append(makeDeckGroup('✧ CONJUROS', sCards));
  }
  deckCol.append(groupsRow);

  // 3. Right Zone: Crisp Tactical Resource Orbs
  const resCol = document.createElement('div');
  resCol.className = 'pm-dock-resources';
  resCol.append(
    makeOrb('●', `Acción ${atkLeft}/${act.turnMaxAttacks || 1}`, `orb-act${actionAvail ? '' : ' spent'}`),
    makeOrb('▲', 'Adicional', `orb-bon${ts.bonus ? '' : ' spent'}`),
    makeOrb('✦', 'Reacción', `orb-rea${ts.reaction ? '' : ' spent'}`),
    makeOrb('⌁', `${formatMeters(remMove)}/${formatMeters(maxSpd)} m`, `orb-mov${remMove > 0 ? '' : ' spent'}`)
  );

  bar.append(actorCol, deckCol, resCol);
}
