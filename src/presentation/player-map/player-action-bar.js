import { formatMeters, signed } from '../../domain/shared/formatters.js';
import { formatWeaponRangeLabel } from '../../domain/combat/attack-rules.js';
import { getUniversalClassActions } from '../../domain/combat/class-capabilities.js';
import { getEffectiveSpeed } from '../../domain/combat/condition-rules.js';
import { hasFeature, hasHuntersMark, hasLargeForm } from '../../domain/combat/combatant-features.js';
import { getSpellMeta } from '../../domain/combat/spell-rules.js';
import { isPointVisibleToPlayers } from '../../domain/map/vision-rules.js';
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

export function renderPlayerActionBar(state, act, sources) {
  const bar = $('#playerActionBar');
  if (!bar) return;
  if (!act || act.type === 'enemy') {
    bar.hidden = true;
    bar.replaceChildren();
    return;
  }

  bar.hidden = false;
  bar.replaceChildren();

  const ts = act.turnState || { action: true, bonus: true, reaction: true };
  const maxSpd = getEffectiveSpeed(act, state.round || 1);
  const atkLeft = act.turnAttacksRemaining ?? 1;
  const actionAvail = ts.action || (act.attackSequenceOpen && atkLeft > 0);
  const preview = state.livePreview && state.livePreview.actorId === act.id ? state.livePreview : null;

  // Header row: PC portrait + Turn Resource Gems + Live Preview Banner
  const top = document.createElement('div');
  top.className = 'pm-bar-top';

  const who = document.createElement('div');
  who.className = 'pm-bar-who';
  if (act.avatar) {
    const img = document.createElement('img');
    img.src = act.avatar; img.alt = act.name;
    who.append(img);
  }
  const whoTxt = document.createElement('div');
  whoTxt.innerHTML = '<b></b><small></small>';
  whoTxt.querySelector('b').textContent = act.name;
  whoTxt.querySelector('small').textContent = act.className || 'Aventurero';
  who.append(whoTxt);

  const gems = document.createElement('div');
  gems.className = 'bg3-gems';
  gems.append(
    makeGem(`● Acción (${atkLeft}/${act.turnMaxAttacks || 1})`, `action${actionAvail ? '' : ' spent'}`),
    makeGem('▲ Adicional', `bonus${ts.bonus ? '' : ' spent'}`),
    makeGem('✦ Reacción', `reaction${ts.reaction ? '' : ' spent'}`),
    makeGem(`⌁ ${formatMeters(act.turnMovement ?? maxSpd)}/${formatMeters(maxSpd)} m`, `move${(act.turnMovement ?? 0) > 0 ? '' : ' spent'}`),
    makeGem(act.turnSpellSlotSpent ? '✧ Espacio 0/1' : '✧ Espacio 1/t', act.turnSpellSlotSpent ? 'spent' : '')
  );
  top.append(who, gems);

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
  bar.append(top);

  // Action Tiles Row: Weapons + Class/Bonus + Spells
  const row = document.createElement('div');
  row.className = 'pm-tiles-row';

  (act.weapons || []).filter(w => w.attack != null).slice(0, 5).forEach(w => {
    const isSel = preview?.weaponName && preview.weaponName.toLowerCase() === w.name.toLowerCase();
    row.append(makeTile(
      w.range ? '🏹' : '⚔',
      `${w.name} ${signed(w.attack)}`,
      `${formatWeaponRangeLabel(w)}${w.mastery ? ` · ★ ${w.mastery}` : ''}`,
      Boolean(isSel),
      !actionAvail
    ));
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
    const blocked = meta.level > 0 && act.turnSpellSlotSpent;
    row.append(makeTile('✧', sp, `${meta.level === 0 ? 'Truco' : `Nv.${meta.level}`}${meta.range ? ` · ${meta.range} m` : ''}`, Boolean(isSel), blocked));
  });

  bar.append(row);
}
