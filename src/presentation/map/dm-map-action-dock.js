import { CUNNING_STRIKE_OPTIONS } from '../../data/rules/actions.js';
import { formatMeters, signed } from '../../domain/shared/formatters.js';
import { hasCunningStrike, hasFeature, hasFiresBurn, hasSneakAttack } from '../../domain/combat/combatant-features.js';
import { formatWeaponRangeLabel } from '../../domain/combat/attack-rules.js';
import { getEffectiveAc } from '../../domain/combat/condition-rules.js';
import { getSpellMeta } from '../../domain/combat/spell-rules.js';
import { computeGridDistanceMeters, evaluateWeaponAttackTactics } from '../../domain/map/distance-tactics.js';
import { activeTurnCombatant, broadcastStateNow, byId, getState, notify, postVttMessage, uiState } from '../../application/store/encounter-store.js';
import { buildDamageSpec, resolveAttackAction } from '../../application/use-cases/attack-resolver.js';
import { useCounter } from '../../application/use-cases/class-actions.js';
import { rollDice3D } from '../dice3d/dice-tray-overlay.js';
import { $ } from '../shared/dom.js';
import { clearMapTargeting } from './dm-map-combat-bar.js';
import { isMapTargetingActive } from './dm-map-range-overlay.js';
import { renderBasicMovesDock } from './dm-map-basic-dock.js';
import { renderSpellAndUnarmedDock } from './dm-map-spell-dock.js';

function sortedTargetCandidates(actor, state) {
  const map = state.map;
  const aTok = map.tokens?.[actor.id];
  return state.combatants
    .filter(x => x.id !== actor.id && !x.defeated && (!map.tokens?.[x.id]?.staged))
    .map(t => ({ t, dist: computeGridDistanceMeters(aTok, actor, map.tokens?.[t.id], t, map), hostile: t.type !== actor.type }))
    .sort((a, b) => (b.hostile - a.hostile) || ((a.dist ?? 999) - (b.dist ?? 999)));
}

function updateDockVerdict(el, d20Raw, atkBonus, targetAc) {
  const val = Number(d20Raw);
  if (!d20Raw || !Number.isFinite(val) || targetAc == null) { el.hidden = true; return; }
  el.hidden = false;
  const total = val + (Number(atkBonus) || 0);
  if (val === 20) { el.className = 'tac-badge warn'; el.textContent = `💥 CRÍTICO (${total})`; }
  else if (val === 1) { el.className = 'tac-badge disadv'; el.textContent = `☠ PIFIA · FALLO`; }
  else if (total >= targetAc) { el.className = 'tac-badge adv'; el.textContent = `✅ IMPACTO (${total} vs CA ${targetAc})`; }
  else { el.className = 'tac-badge disadv'; el.textContent = `✕ FALLO (${total} vs CA ${targetAc})`; }
}

export function renderMapActionDock() {
  const dock = $('#mapActionDock');
  const basicBar = $('#mapBasicMovesBar');
  if (!dock) return;
  const state = getState();
  if (!state.map?.combatAssistMode) {
    dock.hidden = true;
    dock.replaceChildren();
    if (basicBar) renderBasicMovesDock(basicBar, state);
    return;
  }
  if (basicBar) { basicBar.hidden = true; basicBar.replaceChildren(); }
  if (!isMapTargetingActive()) { dock.hidden = true; dock.replaceChildren(); return; }
  const actor = activeTurnCombatant();
  const mc = uiState.mapCombat;
  if (!actor) { dock.hidden = true; return; }

  const candidates = sortedTargetCandidates(actor, state);
  if (!mc.targetId || !byId(mc.targetId) || mc.targetId === actor.id) mc.targetId = candidates[0]?.t?.id || null;
  const target = mc.targetId ? byId(mc.targetId) : null;
  dock.hidden = false; dock.replaceChildren();

  const weapon = mc.weaponIdx !== null ? (actor.weapons || [])[mc.weaponIdx] : null;
  const spellMeta = mc.spellName ? getSpellMeta(mc.spellName) : null;
  state.livePreview = { actorId: actor.id, actorName: actor.name, targetId: target?.id || '', targetName: target?.name || '', weaponName: weapon?.name || '', spellName: mc.spellName || '', title: weapon?.name || mc.spellName || 'Sin armas', kind: weapon ? 'attack' : mc.spellName ? 'spell' : 'unarmed', source: 'dm' };
  broadcastStateNow();

  const head = document.createElement('div');
  head.className = 'dock-head';
  head.innerHTML = '<b></b><button type="button" class="outline-btn dock-close-btn">× Cerrar</button>';
  head.querySelector('b').textContent = weapon
    ? `⚔ ${weapon.name} (${signed(weapon.attack)} · ${formatWeaponRangeLabel(weapon)})${mc.attackMode === 'nick' ? ' · Mellar' : mc.attackMode === 'offhand' ? ' · Mano sec.' : ''}`
    : mc.spellName
      ? `✧ ${mc.spellName} (${spellMeta.level === 0 ? 'Truco' : `Nv.${spellMeta.level}`} · ${spellMeta.range ? `${spellMeta.range} m` : 'Lanzador'})`
      : `👊 Ataque sin armas (${mc.unarmedMode === 'grapple' ? 'Agarre' : mc.unarmedMode === 'shove' ? 'Empujón' : 'Daño'})`;
  head.querySelector('button').addEventListener('click', () => { state.livePreview = null; clearMapTargeting(); broadcastStateNow(); notify('map'); });
  dock.append(head);

  const targetRow = document.createElement('div');
  targetRow.className = 'dock-target-chips';
  const hint = document.createElement('span');
  hint.className = 'dock-hint-lbl';
  hint.textContent = 'Objetivo (clic en mapa):';
  targetRow.append(hint);
  candidates.slice(0, 7).forEach(({ t, dist }) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `dock-target-chip${t.id === target?.id ? ' active' : ''}`;
    chip.textContent = `${t.name}${dist != null ? ` · ${formatMeters(dist)} m` : ''}`;
    chip.addEventListener('click', () => { mc.targetId = t.id; state.currentTargetId = t.id; notify('map'); });
    targetRow.append(chip);
  });
  dock.append(targetRow);

  const badges = document.createElement('div');
  badges.className = 'dock-tactics-badges';
  const addBadge = (txt, cls = '') => { const s = document.createElement('span'); s.className = `tac-badge ${cls}`.trim(); s.textContent = txt; badges.append(s); };

  if (!weapon) { renderSpellAndUnarmedDock({ dock, badges, addBadge, actor, target, state, mc, spellMeta }); return; }

  const tac = evaluateWeaponAttackTactics({ attacker: actor, weapon, target, state, cover: mc.cover });
  const targetAc = target ? (getEffectiveAc(target) + tac.coverAcBonus) : null;
  if (tac.distanceM != null) addBadge(tac.inRange ? `📏 ${formatMeters(tac.distanceM)} m (${tac.rangeStatus === 'long' ? 'Rango largo' : 'En alcance'})` : `⛔ ${formatMeters(tac.distanceM)} m (Fuera de alcance)`, !tac.inRange ? 'disadv' : tac.rangeStatus === 'long' ? 'warn' : 'adv');
  if (tac.lineBlocked) addBadge('🧱 Pared bloquea visión', 'disadv');
  addBadge(tac.netRollMode === 'advantage' ? '▲ VENTAJA' : tac.netRollMode === 'disadvantage' ? '▼ DESVENTAJA' : '● NORMAL', tac.netRollMode === 'advantage' ? 'adv' : tac.netRollMode === 'disadvantage' ? 'disadv' : '');
  tac.advReasons.forEach(r => addBadge(`+ ${r}`, 'adv'));
  tac.disadvReasons.forEach(r => addBadge(`- ${r}`, 'disadv'));
  if (weapon.mastery) addBadge(`★ ${weapon.mastery}`, 'warn');
  dock.append(badges);

  const optRow = document.createElement('div');
  optRow.className = 'dock-inputs';
  const coverSel = document.createElement('select');
  coverSel.setAttribute('aria-label', 'Cobertura del objetivo');
  coverSel.innerHTML = '<option value="none">Sin cobertura</option><option value="half">Media (+2 CA)</option><option value="three_quarters">¾ (+5 CA)</option>';
  coverSel.value = mc.cover || 'none';
  coverSel.addEventListener('change', e => { mc.cover = e.target.value; notify('map'); });
  optRow.append(coverSel);

  const toggles = {};
  const addChk = (id, label, checked = false) => {
    const l = document.createElement('label');
    l.className = 'dock-chk'; l.innerHTML = '<input type="checkbox"><span></span>';
    const inp = l.querySelector('input'); inp.checked = checked;
    l.querySelector('span').textContent = label; toggles[id] = inp; optRow.append(l);
  };
  addChk('crit', 'Crítico', tac.autoCrit);
  if (hasSneakAttack(actor) && !actor.turnSneakUsed) addChk('sneak', 'Furtivo', tac.sneakEligible);
  if (hasFeature(actor, /ataque temerario/i)) addChk('reckless', 'Temerario', actor.turnRecklessActive);
  if (actor.raging) addChk('rage', 'Furia', true);
  if (actor.raging && hasFeature(actor, /frenes[ií]/i) && !actor.turnFrenzyUsed) addChk('frenzy', 'Frenesí', actor.turnRecklessActive);
  if (hasFeature(actor, /emboscador pavoroso/i) && !actor.turnDreadUsed && (useCounter('dreadful-strike', actor)?.remaining || 0) > 0) addChk('dread', 'Emboscador +2d6', false);
  if (hasFiresBurn(actor) && !actor.turnFiresBurnUsed && (useCounter('fires-burn', actor)?.remaining || 0) > 0) addChk('firesBurn', 'Fuego +1d10', false);
  if (tac.spec.isMelee) addChk('nonLethal', 'Noquear', false);

  let cunningSel = null;
  if (hasCunningStrike(actor) && !actor.turnSneakUsed) {
    cunningSel = document.createElement('select');
    CUNNING_STRIKE_OPTIONS.forEach(o => { const op = document.createElement('option'); op.value = o.id; op.textContent = o.name; cunningSel.append(op); });
    optRow.append(cunningSel);
  }
  dock.append(optRow);

  const resolveRow = document.createElement('div');
  resolveRow.className = 'dock-inputs';
  const formulaEl = document.createElement('code');
  const getFlags = () => ({
    attackMode: mc.attackMode, critical: Boolean(toggles.crit?.checked), sneak: Boolean(toggles.sneak?.checked),
    cunningStrike: cunningSel?.value || 'none', reckless: Boolean(toggles.reckless?.checked), recklessActive: Boolean(toggles.reckless?.checked),
    rage: Boolean(toggles.rage?.checked), frenzy: Boolean(toggles.frenzy?.checked), dread: Boolean(toggles.dread?.checked), firesBurn: Boolean(toggles.firesBurn?.checked)
  });
  const refreshFormula = () => {
    const spec = buildDamageSpec(actor, weapon, target, getFlags());
    formulaEl.textContent = `Dados: ${spec.formula} (${spec.totalDice} ${spec.totalDice === 1 ? 'dado' : 'dados'})`;
  };
  refreshFormula();
  Object.values(toggles).forEach(el => el.addEventListener('change', refreshFormula));
  cunningSel?.addEventListener('change', refreshFormula);

  const d20Inp = document.createElement('input');
  d20Inp.type = 'number'; d20Inp.inputMode = 'numeric'; d20Inp.min = '1'; d20Inp.max = '20'; d20Inp.placeholder = 'd20…';
  d20Inp.setAttribute('aria-label', 'Resultado del dado d20');
  const verdictPill = document.createElement('span');
  verdictPill.className = 'tac-badge'; verdictPill.hidden = true;
  d20Inp.addEventListener('input', () => updateDockVerdict(verdictPill, d20Inp.value.trim(), weapon.attack, targetAc));

  const dmgInp = document.createElement('input');
  dmgInp.type = 'number'; dmgInp.inputMode = 'numeric'; dmgInp.min = '0'; dmgInp.placeholder = 'Daño…';
  dmgInp.setAttribute('aria-label', 'Daño total infligido');

  const commitAttack = () => {
    const ok = resolveAttackAction({
      c: actor, actionName: mc.attackMode === 'nick' ? 'Mellar (Nick)' : mc.attackMode === 'offhand' ? 'Mano secundaria' : 'Ataque desde mapa',
      attackMode: mc.attackMode, weapon, target, flags: getFlags(), d20Raw: d20Inp.value.trim(), dmgRaw: dmgInp.value.trim(),
      cover: mc.cover, nonLethal: Boolean(toggles.nonLethal?.checked)
    });
    if (ok) { state.livePreview = null; clearMapTargeting(); notify('all'); }
  };

  const quickRollBtn = document.createElement('button');
  quickRollBtn.type = 'button'; quickRollBtn.className = 'outline-btn'; quickRollBtn.textContent = '🎲 d20 3D';
  quickRollBtn.addEventListener('click', async () => {
    const res = await rollDice3D({ dice: [{ sides: 20, count: tac.netRollMode === 'normal' ? 1 : 2 }], modifier: Number(weapon.attack) || 0, label: `${actor.name} · ${weapon.name}`, rollMode: tac.netRollMode, theme: 'gold', targetAc, targetName: target?.name || '', revealAc: true, onBroadcast: spec => postVttMessage({ type: 'DICE_3D_ROLL', spec }) });
    if (res.chosenD20 != null) { d20Inp.value = String(res.chosenD20); updateDockVerdict(verdictPill, d20Inp.value, weapon.attack, targetAc); }
    if (res.isCrit && toggles.crit) { toggles.crit.checked = true; refreshFormula(); }
  });
  const dmg3dBtn = document.createElement('button');
  dmg3dBtn.type = 'button'; dmg3dBtn.className = 'outline-btn'; dmg3dBtn.textContent = '💥 Daño 3D';
  dmg3dBtn.title = 'Tira el daño en 3D y lo descuenta automáticamente al objetivo';
  dmg3dBtn.addEventListener('click', async () => {
    const spec = buildDamageSpec(actor, weapon, target, getFlags());
    const dice = (spec.diceList || []).map(d => ({ sides: d.sides, count: d.count }));
    const res = await rollDice3D({ dice: dice.length ? dice : [{ sides: 6, count: 1 }], modifier: spec.flatBonus || 0, label: `Daño · ${weapon.name}${target ? ` → ${target.name}` : ''}`, theme: toggles.crit?.checked ? 'crimson' : 'emerald', onBroadcast: s => postVttMessage({ type: 'DICE_3D_ROLL', spec: s }) });
    dmgInp.value = String(Math.max(0, res.total));
    commitAttack();
  });

  const applyBtn = document.createElement('button');
  applyBtn.type = 'button'; applyBtn.className = 'primary-btn'; applyBtn.textContent = 'Aplicar ✓';
  applyBtn.addEventListener('click', commitAttack);
  resolveRow.append(formulaEl, d20Inp, quickRollBtn, verdictPill, dmgInp, dmg3dBtn, applyBtn);
  dock.append(resolveRow);
}
