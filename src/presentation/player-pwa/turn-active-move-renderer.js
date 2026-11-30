import { MASTERY_DESCRIPTIONS } from '../../data/rules/actions.js';
import { formatMeters, normalizeText, signed } from '../../domain/shared/formatters.js';
import { analyzeDiceExpressions } from '../../domain/dice/dice-analyzer.js';
import { getAbilityMod, getSkillBonus } from '../../domain/combat/combatant-stats.js';
import {
  canAddOffhandMod,
  getFrenzyDiceCount,
  getRageDamageBonus,
  getSneakDiceCount,
  hasFeature,
  hasFiresBurn,
  hasHuntersMark,
  isMeleeStrengthWeapon,
  isSneakEligibleWeapon
} from '../../domain/combat/combatant-features.js';
import { stripPositiveDamageMod } from '../../domain/combat/attack-rules.js';
import { getSpellcastingMod, getSpellMeta } from '../../domain/combat/spell-rules.js';
import { $, $$ } from '../shared/dom.js';
import { isLiveConnected, pwaState, renderDicePills } from './pwa-state.js';
import { buildMobile3dRollButtons, buildSimple3dRollButton } from './mobile-dice-sender.js';
import { renderClassModsForAttack } from './turn-class-mods-renderer.js';

function buildAttackDiceView(c, move, diceRoot, dice3dSlot) {
  const w = move.weapon;
  const mods = pwaState.classMods;
  const effectiveMode = (mods.reckless && isMeleeStrengthWeapon(w)) || mods.steadyAim ? 'advantage' : pwaState.rollMode;
  const d20Qty = effectiveMode === 'normal' ? 1 : 2;
  const atkText = effectiveMode === 'advantage'
    ? `2×d20 (mayor) ${signed(w.attack)}`
    : effectiveMode === 'disadvantage'
      ? `2×d20 (menor) ${signed(w.attack)}`
      : `1×d20 ${signed(w.attack)}`;

  const isSecondary = move.attackMode === 'offhand' || move.attackMode === 'nick';
  const keepMod = !isSecondary || canAddOffhandMod(c, w);
  const baseDmg = keepMod ? w.damage : stripPositiveDamageMod(w.damage);
  const dmgTerms = [baseDmg];
  const appliedNotes = keepMod ? [] : ['Sin mod. positivo (arma Ligera)'];
  if (mods.huntersMark && hasHuntersMark(c)) { dmgTerms.push('1d6'); appliedNotes.push('+1d6 Marca'); }
  if (mods.dreadfulStrike && hasFeature(c, /emboscador pavoroso/i)) { dmgTerms.push('2d6'); appliedNotes.push('+2d6 Emboscador'); }
  if (mods.rage && hasFeature(c, /^furia$/i) && isMeleeStrengthWeapon(w)) { const rb = getRageDamageBonus(c); dmgTerms.push(String(rb)); appliedNotes.push(`+${rb} Furia`); }
  if (mods.frenzy && hasFeature(c, /frenes[ií]/i) && isMeleeStrengthWeapon(w)) { const fd = getFrenzyDiceCount(c); dmgTerms.push(`${fd}d6`); appliedNotes.push(`+${fd}d6 Frenesí`); }
  if (mods.firesBurn && hasFiresBurn(c)) { dmgTerms.push('1d10'); appliedNotes.push('+1d10 Fuego'); }
  if (mods.sneakAttack && hasFeature(c, /ataque furtivo/i) && isSneakEligibleWeapon(w)) { const n = getSneakDiceCount(c); dmgTerms.push(`${n}d6`); appliedNotes.push(`+${n}d6 Furtivo`); }

  const dmgInfo = analyzeDiceExpressions(dmgTerms, pwaState.critMode);
  const steps = document.createElement('div');
  steps.className = 'dice-steps';

  const atkBox = document.createElement('div');
  atkBox.className = 'dice-box atk';
  atkBox.innerHTML = `<span class="dice-box-label">1. IMPACTAR (DADO FÍSICO)</span><div class="dice-formula-big">${atkText}</div><div class="dice-pills-row"></div><span class="dice-box-sub"></span>`;
  atkBox.querySelector('.dice-pills-row').append(renderDicePills([{ count: d20Qty, sides: 20 }], Number(w.attack) || 0));
  atkBox.querySelector('.dice-box-sub').textContent = 'Tirá en la mesa y cantale al DM el número del d20.';

  const dmgBox = document.createElement('div');
  dmgBox.className = `dice-box dmg${pwaState.critMode ? ' crit' : ''}`;
  dmgBox.innerHTML = `<span class="dice-box-label">${pwaState.critMode ? '2. DAÑO CRÍTICO (×2 DADOS)' : '2. SI IMPACTA (DAÑO)'}</span><div class="dice-formula-big">${dmgInfo.formula}</div><div class="dice-pills-row"></div><span class="dice-box-sub"></span>`;
  dmgBox.querySelector('.dice-pills-row').append(renderDicePills(dmgInfo.diceList, dmgInfo.flatBonus));
  dmgBox.querySelector('.dice-box-sub').textContent = `Agarrá ${dmgInfo.totalDice} ${dmgInfo.totalDice === 1 ? 'dado' : 'dados'} (${dmgInfo.breakdown})${w.type ? ` · ${w.type}` : ''}`;

  steps.append(atkBox, dmgBox);
  if (move.condEval && (move.condEval.adv.length || move.condEval.disadv.length)) {
    const condBanner = document.createElement('div');
    condBanner.className = `mob-cond-eval ${move.condEval.netMode}`;
    const reasons = [...move.condEval.adv.map(r => `▲ ${r}`), ...move.condEval.disadv.map(r => `▼ ${r}`)].join(' · ');
    condBanner.textContent = `${move.condEval.netMode === 'advantage' ? 'VENTAJA' : move.condEval.netMode === 'disadvantage' ? 'DESVENTAJA' : 'NORMAL (se anulan)'}: ${reasons}`;
    diceRoot.append(condBanner);
  }
  diceRoot.append(steps);
  if (dice3dSlot) dice3dSlot.append(buildMobile3dRollButtons({ c, w, d20Qty, effectiveMode, dmgInfo }));

  const modeLabel = effectiveMode === 'advantage' ? 'Ventaja' : effectiveMode === 'disadvantage' ? 'Desventaja' : '';
  return {
    diceSummary: `${atkText} / Daño ${dmgInfo.formula}`,
    modifiersLabel: [modeLabel, pwaState.critMode ? 'Crítico ×2' : '', ...appliedNotes].filter(Boolean).join(' · ')
  };
}

export function renderActiveMovePanel(c, onRerender) {
  const move = pwaState.selectedMove;
  const panel = $('#activeMovePanel');
  const choices = $('#turnChoicesPanel');
  const dice3dPanel = $('#dice3dPanel');
  const dice3dSlot = $('#dice3dSlot');
  if (dice3dSlot) dice3dSlot.replaceChildren();
  if (!move) {
    panel.hidden = true;
    choices.hidden = false;
    if (dice3dPanel) dice3dPanel.hidden = true;
    return null;
  }

  panel.hidden = false;
  choices.hidden = true;

  $('#activeMoveCostBadge').textContent = move.costLabel || 'Acción';
  $('#activeMoveKicker').textContent = move.kind === 'attack' ? 'ATAQUE CON ARMA' : move.kind === 'spell' ? 'CONJURO' : 'ACCIÓN ELEGIDA';
  $('#activeMoveTitle').textContent = `${move.icon || '✦'} ${move.title}`;
  $('#activeMoveDesc').textContent = move.desc || '';

  const isAttack = move.kind === 'attack' && !!move.weapon;
  $('#activeMoveModsWrap').hidden = !isAttack;
  if (isAttack) {
    $$('.seg-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.rollMode === pwaState.rollMode));
    const critBtn = $('#critToggleBtn');
    critBtn.classList.toggle('active', pwaState.critMode);
    critBtn.setAttribute('aria-pressed', pwaState.critMode ? 'true' : 'false');
    renderClassModsForAttack(c, onRerender);
  }
  const diceRoot = $('#activeMoveDiceBox');
  diceRoot.replaceChildren();
  let summaryMeta = { diceSummary: '', modifiersLabel: '' };
  const addSimpleBox = (cls, lbl, big, sub) => {
    const box = document.createElement('div');
    box.className = `dice-box ${cls}`;
    box.innerHTML = `<span class="dice-box-label">${lbl}</span><div class="dice-formula-big">${big}</div><span class="dice-box-sub">${sub}</span>`;
    return box;
  };
  if (isAttack) {
    summaryMeta = buildAttackDiceView(c, move, diceRoot, dice3dSlot);
  } else if (move.kind === 'spell') {
    const meta = getSpellMeta(move.spellName);
    const steps = document.createElement('div');
    steps.className = 'dice-steps';
    const row3d = document.createElement('div');
    row3d.className = 'mob-3d-row';
    if (meta.attack) {
      steps.append(addSimpleBox('atk', 'ATAQUE CONJURO', `1×d20 ${signed(c.spells?.attack || 0)}`, 'Tirá 1×d20 y cantale el resultado al DM'));
      summaryMeta.diceSummary = `1×d20 ${signed(c.spells?.attack || 0)}`;
      row3d.append(buildSimple3dRollButton({ c, label: `${c.name} · ${move.spellName}`, rollKind: 'attack', diceList: [{ sides: 20, count: 1 }], modifier: Number(c.spells?.attack) || 0, theme: 'arcane', btnText: '🎲 Ataque en TV' }));
    } else if (meta.save) {
      steps.append(addSimpleBox('atk', 'SALVACIÓN ENEMIGO', `${meta.save} CD ${c.spells?.saveDc ?? '—'}`, 'El DM tira la salvación del objetivo'));
    }
    if (meta.heal || meta.damage) {
      const info = meta.heal ? analyzeDiceExpressions([meta.heal, String(getSpellcastingMod(c))]) : analyzeDiceExpressions([meta.damage]);
      const box = document.createElement('div');
      box.className = `dice-box ${meta.heal ? 'heal' : 'dmg'}`;
      box.innerHTML = `<span class="dice-box-label">${meta.heal ? 'DADOS DE CURACIÓN' : 'DADOS DE DAÑO'}</span><div class="dice-formula-big">${info.formula}</div><div class="dice-pills-row"></div><span class="dice-box-sub">${info.breakdown}${meta.dmgType ? ` · ${meta.dmgType}` : ''}</span>`;
      box.querySelector('.dice-pills-row').append(renderDicePills(info.diceList, info.flatBonus));
      steps.append(box);
      summaryMeta.diceSummary = [summaryMeta.diceSummary, info.formula].filter(Boolean).join(' / ');
      row3d.append(buildSimple3dRollButton({ c, label: `${move.spellName} · ${c.name}`, rollKind: meta.heal ? 'heal' : 'damage', diceList: info.diceList, modifier: info.flatBonus, theme: meta.heal ? 'emerald' : 'arcane', btnText: meta.heal ? '✚ Curación en TV' : '✨ Daño en TV' }));
    }
    if (steps.children.length) diceRoot.append(steps);
    if (row3d.children.length && dice3dSlot) dice3dSlot.append(row3d);
  } else if (move.kind === 'potion') {
    const info = analyzeDiceExpressions(['2d4+2']);
    const box = document.createElement('div');
    box.className = 'dice-box heal';
    box.innerHTML = `<span class="dice-box-label">DADOS DE CURACIÓN</span><div class="dice-formula-big">${info.formula}</div><div class="dice-pills-row"></div><span class="dice-box-sub">Tirá 2×d4 + 2 y cantale el total al DM</span>`;
    box.querySelector('.dice-pills-row').append(renderDicePills(info.diceList, info.flatBonus));
    diceRoot.append(box);
    if (dice3dSlot) dice3dSlot.append(buildSimple3dRollButton({ c, label: `${c.name} · Poción de curación`, rollKind: 'heal', diceList: info.diceList, modifier: info.flatBonus, theme: 'emerald', btnText: '✚ Tirar poción en TV' }));
    summaryMeta.diceSummary = '2d4+2 curación';
  } else if (move.standardId === 'std-hide') {
    const stealth = getSkillBonus(c, 'Sigilo') ?? getAbilityMod(c, 'Des');
    diceRoot.append(addSimpleBox('atk', 'PRUEBA DE SIGILO (CD 15)', `1×d20 ${signed(stealth)}`, 'Tirá 1×d20 físico y cantale el número al DM'));
    if (dice3dSlot) dice3dSlot.append(buildSimple3dRollButton({ c, label: `${c.name} · Sigilo`, rollKind: 'check', diceList: [{ sides: 20, count: 1 }], modifier: Number(stealth) || 0, theme: 'arcane', btnText: '🎲 Tirar Sigilo en TV' }));
    summaryMeta.diceSummary = `1×d20 ${signed(stealth)} (CD 15)`;
  } else if (move.kind === 'movement') {
    diceRoot.append(addSimpleBox('neutral', 'DESPLAZAMIENTO', `${formatMeters(move.distanceMeters, true)} m`, 'Indicale al DM hacia dónde movés tu ficha en el mapa.'));
    summaryMeta.diceSummary = `${formatMeters(move.distanceMeters, true)} m`;
  } else {
    diceRoot.append(addSimpleBox('neutral', 'SIN TIRADA DE DADOS', move.preview || 'Efecto directo', 'Confirmá para avisar al DM y seguir tu turno.'));
  }

  const live = isLiveConnected();
  const isWaiting = live && pwaState.livePayload?.activeTurnId && pwaState.livePayload.activeTurnId !== c.id;
  const blockedByWait = isWaiting && move.resourceKind !== 'reaction';
  if (dice3dPanel) {
    dice3dPanel.hidden = !dice3dSlot || dice3dSlot.children.length === 0;
    const kicker = $('#dice3dKicker');
    if (kicker) kicker.textContent = live ? '🎲 DADOS VIRTUALES (SALEN EN EL TV CON SONIDO)' : '🎲 DADOS VIRTUALES 3D';
  }

  const noteEl = $('#activeMoveNote');
  const mDesc = isAttack && move.weapon.mastery ? MASTERY_DESCRIPTIONS[normalizeText(move.weapon.mastery)] : '';
  noteEl.hidden = !mDesc;
  if (mDesc) noteEl.textContent = mDesc;
  $('#activeMoveWaitingBox').hidden = !pwaState.waitingForDm;
  const sendBtn = $('#sendMoveBtn');
  sendBtn.disabled = blockedByWait;
  sendBtn.textContent = blockedByWait
    ? '⏳ Planeando (disponible en tu turno)'
    : pwaState.waitingForDm ? '↻ Reenviar aviso al DM' : (live ? '📤 Enviar acción al DM' : '✓ Marcar acción realizada');
  $('#continueTurnBtn').hidden = !pwaState.waitingForDm;
  return summaryMeta;
}
