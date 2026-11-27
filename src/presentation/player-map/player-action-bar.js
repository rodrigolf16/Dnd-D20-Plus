import { formatMeters, hpClass, signed } from '../../domain/shared/formatters.js';
import { formatWeaponRangeLabel } from '../../domain/combat/attack-rules.js';
import { getUniversalClassActions } from '../../domain/combat/class-capabilities.js';
import { getEffectiveAc, getEffectiveSpeed } from '../../domain/combat/condition-rules.js';
import { hasFeature, hasHuntersMark, hasLargeForm } from '../../domain/combat/combatant-features.js';
import { getSpellMeta } from '../../domain/combat/spell-rules.js';
import { isPointVisibleToPlayers } from '../../domain/map/vision-rules.js';
import { collectRealLightSources, isUmbralInvisible } from '../../domain/map/enemy-vision-rules.js';
import { $ } from '../shared/dom.js';

function makeGem(text, cls = '') {
  const s = document.createElement('span');
  s.className = `bg3-gem ${cls}`.trim();
  s.textContent = text;
  return s;
}

function makeTile(icon, title, sub, active = false, spent = false) {
  const el = document.createElement('div');
  el.className = `pm-tile${active ? ' active' : ''}${spent ? ' spent' : ''}`;
  el.innerHTML = '<b></b><small></small>';
  el.querySelector('b').textContent = `${icon} ${title}`;
  el.querySelector('small').textContent = sub;
  return el;
}

function renderPartyTurnStrip(state, sources) {
  const strip = document.createElement('div');
  strip.className = 'pm-queue-strip';
  const m = state.map || {};
  const visible = (state.combatants || []).filter(c => {
    if (c.type !== 'enemy') return true;
    const tok = m.tokens?.[c.id];
    if (!tok || tok.hidden || tok.staged) return false;
    return isPointVisibleToPlayers(tok.x, tok.y, state, sources);
  });
  const startIdx = Math.max(0, visible.findIndex(x => x.id === state.activeTurnId));
  const ordered = [...visible.slice(startIdx), ...visible.slice(0, startIdx)];
  ordered.slice(0, 7).forEach((c, idx) => {
    const chip = document.createElement('span');
    chip.className = `pm-q-chip${c.id === state.activeTurnId ? ' now' : ''}${c.type === 'enemy' ? ' enemy' : ''}${c.defeated || c.hp <= 0 ? ' down' : ''}`;
    const hpTxt = c.type === 'enemy' ? (c.defeated || c.hp <= 0 ? ' · ☠' : '') : ` · ${c.hp}/${c.maxHp}`;
    chip.textContent = `${idx === 0 ? '▶ ' : ''}${c.name}${hpTxt}`;
    strip.append(chip);
  });
  return strip;
}

export function renderPlayerActionBar(state, act, sources) {
  const bar = $('#playerActionBar');
  if (!bar) return;
  if (!act || act.type === 'enemy') {
    bar.hidden = false;
    bar.replaceChildren(renderPartyTurnStrip(state, sources));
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

  // Top Row: Active Character Vitals (HP, AC, Conditions) + Turn Moves & Movement Distance + Live Preview
  const top = document.createElement('div');
  top.className = 'pm-bar-top';

  const who = document.createElement('div');
  who.className = 'pm-bar-who';
  if (act.avatar) {
    const img = document.createElement('img');
    img.src = act.avatar; img.alt = act.name;
    who.append(img);
  }
  const pct = act.maxHp > 0 ? Math.max(0, Math.min(100, (act.hp / act.maxHp) * 100)) : 0;
  const vitals = document.createElement('div');
  vitals.className = 'pm-vitals-col';
  vitals.innerHTML = `<div class="pm-vitals-line"><b></b><span class="pm-hp-txt"></span><span class="pm-ac-txt"></span></div><div class="pm-hp-track"><i class="${hpClass(act.hp, act.maxHp)}" style="width:${pct}%"></i></div>`;
  vitals.querySelector('b').textContent = act.name;
  vitals.querySelector('.pm-hp-txt').textContent = `♥ ${act.hp}/${act.maxHp}${act.tempHp ? ` +${act.tempHp}T` : ''} PG`;
  vitals.querySelector('.pm-ac-txt').textContent = `🛡 CA ${getEffectiveAc(act)}`;
  who.append(vitals);

  // Active conditions & states right next to vitals
  const condRow = document.createElement('div');
  condRow.className = 'pm-status-pills';
  const statuses = [];
  const lights = collectRealLightSources(state);
  if (state.map && isUmbralInvisible(act, state.map.tokens?.[act.id], state, lights)) statuses.push('👻 Invisible');
  if (act.raging) statuses.push('🔥 Furia');
  if (act.concentration?.spell) statuses.push(`◎ ${act.concentration.spell}`);
  if (act.largeFormActive) statuses.push('⬆ Grande 2×2');
  if (act.wildShaped) statuses.push('🐺 Forma salvaje');
  if (act.exhaustion > 0) statuses.push(`😮‍💨 Cans.${act.exhaustion}`);
  (act.conditions || []).forEach(cond => { if (!statuses.some(s => s.includes(cond))) statuses.push(cond); });
  if (!statuses.length) statuses.push('✓ Sin estados');
  statuses.slice(0, 5).forEach(st => {
    const sp = document.createElement('span');
    sp.className = 'pm-status-pill';
    sp.textContent = st;
    condRow.append(sp);
  });

  const gems = document.createElement('div');
  gems.className = 'bg3-gems';
  gems.append(
    makeGem(`● Acción (${atkLeft}/${act.turnMaxAttacks || 1})`, `action${actionAvail ? '' : ' spent'}`),
    makeGem('▲ Adicional', `bonus${ts.bonus ? '' : ' spent'}`),
    makeGem('✦ Reacción', `reaction${ts.reaction ? '' : ' spent'}`),
    makeGem(`⌁ Mov: ${formatMeters(remMove)}/${formatMeters(maxSpd)} m`, `move${remMove > 0 ? '' : ' spent'}`),
    makeGem(act.turnSpellSlotSpent ? '✧ Espacio 0/1' : '✧ Espacio 1/t', act.turnSpellSlotSpent ? 'spent' : '')
  );

  top.append(who, condRow, gems);

  if (preview && (preview.title || preview.targetName)) {
    const tgt = preview.targetId ? state.combatants.find(x => x.id === preview.targetId) : null;
    const tgtTok = tgt ? state.map?.tokens?.[tgt.id] : null;
    const tgtSafeVisible = !tgt || tgt.type !== 'enemy' || (!tgtTok?.hidden && !tgtTok?.staged && isPointVisibleToPlayers(tgtTok.x, tgtTok.y, state, sources));
    const tgtLabel = tgtSafeVisible && preview.targetName ? ` → 🎯 ${preview.targetName}` : '';
    const pBanner = document.createElement('div');
    pBanner.className = 'pm-preview-banner';
    pBanner.textContent = `${preview.source === 'mobile' ? '📱' : '⚔'} ${act.name}: ${preview.title || 'Apuntando'}${tgtLabel}`;
    top.append(pBanner);
  }
  bar.append(top, renderPartyTurnStrip(state, sources));

  // Bottom Row: Equipped Weapons + Class/Bonus + Spells
  const row = document.createElement('div');
  row.className = 'pm-tiles-row';
  const atkWeapons = (act.weapons || []).filter(w => w.attack != null);
  const eqExplicit = atkWeapons.filter(w => w.equipped === true);
  const shownWeapons = eqExplicit.length ? eqExplicit : atkWeapons.filter(w => w.equipped !== false).slice(0, 4);

  shownWeapons.forEach(w => {
    const isSel = preview?.weaponName && preview.weaponName.toLowerCase() === w.name.toLowerCase();
    row.append(makeTile(w.range ? '🏹' : '⚔', `${w.name} ${signed(w.attack)}`, `${formatWeaponRangeLabel(w)}${w.mastery ? ` · ★ ${w.mastery}` : ''}`, Boolean(isSel), !actionAvail));
  });

  if (hasFeature(act, /^furia$/i)) row.append(makeTile('🔥', act.raging ? 'Furia activa' : 'Furia', 'Adicional', act.raging, !act.raging && !ts.bonus));
  if (hasLargeForm(act)) row.append(makeTile('⬆', 'Forma grande', 'Adic. · 2×2', act.largeFormActive, !act.largeFormActive && !ts.bonus));
  if (hasFeature(act, /^forma salvaje$/i)) row.append(makeTile('🐺', 'Forma salvaje', 'Adic. · Luna', act.wildShaped, !act.wildShaped && !ts.bonus));
  if (hasHuntersMark(act)) row.append(makeTile('◎', 'Marca cazador', 'Adic. · +1d6', Boolean(act.markedTargetId), !ts.bonus));
  if (hasFeature(act, /acción astuta/i)) row.append(makeTile('⚡', 'Acción astuta', 'Adicional', false, !ts.bonus));
  if (hasFeature(act, /puntería certera/i)) row.append(makeTile('🎯', 'Puntería certera', 'Adic. · Ventaja', act.steadyAimActive, !ts.bonus || act.turnMoved));

  getUniversalClassActions(act).slice(0, 4).forEach(u => {
    const spent = (u.cost === 'bonus' && !ts.bonus) || (u.cost === 'action' && !ts.action);
    row.append(makeTile(u.icon, u.name, u.cost === 'free' ? 'Sin acción' : u.cost === 'bonus' ? 'Adicional' : 'Acción', false, spent));
  });

  (act.spells?.names || []).slice(0, 5).forEach(sp => {
    const meta = getSpellMeta(sp);
    const isSel = preview?.spellName && preview.spellName.toLowerCase() === sp.toLowerCase();
    row.append(makeTile('✧', sp, `${meta.level === 0 ? 'Truco' : `Nv.${meta.level}`}${meta.range ? ` · ${meta.range} m` : ''}`, Boolean(isSel), meta.level > 0 && act.turnSpellSlotSpent));
  });

  bar.append(row);
}
