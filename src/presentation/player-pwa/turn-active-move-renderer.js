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
import { rollDice3D } from '../dice3d/dice-tray-overlay.js';
import { $, $$ } from '../shared/dom.js';
import { isLiveConnected, pwaState, renderDicePills } from './pwa-state.js';

function renderClassModsForAttack(c, onRerender) {
  const modBar = $('#classModsBar');
  modBar.replaceChildren();
  const defs = [];
  if (hasHuntersMark(c)) defs.push({ key: 'huntersMark', label: '◎ Marca (+1d6)' });
  if (hasFeature(c, /emboscador pavoroso/i)) defs.push({ key: 'dreadfulStrike', label: '🌑 Emboscador (+2d6)' });
  if (hasFeature(c, /^furia$/i)) defs.push({ key: 'rage', label: `🔥 Furia (+${getRageDamageBonus(c)})` });
  if (hasFeature(c, /ataque temerario/i)) defs.push({ key: 'reckless', label: '⚡ Temerario' });
  if (hasFeature(c, /frenes[ií]/i)) defs.push({ key: 'frenzy', label: `💢 Frenesí (+${getFrenzyDiceCount(c)}d6)` });
  if (hasFiresBurn(c)) defs.push({ key: 'firesBurn', label: '🔥 Fuego (+1d10)' });
  if (hasFeature(c, /ataque furtivo/i)) defs.push({ key: 'sneakAttack', label: `🗡 Furtivo (+${getSneakDiceCount(c)}d6)` });
  if (hasFeature(c, /punter[ií]a certera/i)) defs.push({ key: 'steadyAim', label: '🎯 Puntería' });

  modBar.hidden = defs.length === 0;
  defs.forEach(def => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `mod-pill${pwaState.classMods[def.key] ? ' active' : ''}`;
    b.textContent = def.label;
    b.addEventListener('click', () => {
      pwaState.classMods[def.key] = !pwaState.classMods[def.key];
      if ((def.key === 'reckless' || def.key === 'steadyAim') && pwaState.classMods[def.key]) pwaState.rollMode = 'advantage';
      if (def.key === 'frenzy' && pwaState.classMods.frenzy) {
        pwaState.classMods.rage = true;
        pwaState.classMods.reckless = true;
        pwaState.rollMode = 'advantage';
      }
      onRerender();
    });
    modBar.append(b);
  });
}

function buildAttackDiceView(c, move, diceRoot) {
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
  const appliedNotes = keepMod ? [] : ['Sin mod. positivo (Ligera p. 214)'];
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
  atkBox.querySelector('.dice-box-sub').textContent = 'Tirá en la mesa y decile al DM el número del d20.';

  const dmgBox = document.createElement('div');
  dmgBox.className = `dice-box dmg${pwaState.critMode ? ' crit' : ''}`;
  dmgBox.innerHTML = `<span class="dice-box-label">${pwaState.critMode ? '2. DAÑO CRÍTICO (×2 DADOS)' : '2. SI IMPACTA (DAÑO)'}</span><div class="dice-formula-big">${dmgInfo.formula}</div><div class="dice-pills-row"></div><span class="dice-box-sub"></span>`;
  dmgBox.querySelector('.dice-pills-row').append(renderDicePills(dmgInfo.diceList, dmgInfo.flatBonus));
  dmgBox.querySelector('.dice-box-sub').textContent = `Agarrá ${dmgInfo.totalDice} ${dmgInfo.totalDice === 1 ? 'dado' : 'dados'} (${dmgInfo.breakdown})${w.type ? ` · ${w.type}` : ''}`;

  steps.append(atkBox, dmgBox);
  const roll3dRow = document.createElement('div');
  roll3dRow.style.cssText = 'display:flex;gap:8px;margin-top:8px';
  const bAtk = document.createElement('button');
  bAtk.type = 'button'; bAtk.className = 'btn-outline'; bAtk.style.flex = '1'; bAtk.textContent = '🎲 Tirar d20 en 3D';
  bAtk.addEventListener('click', () => rollDice3D({ dice: [{ sides: 20, count: d20Qty }], modifier: Number(w.attack) || 0, label: `${c.name} · ${w.name}`, rollMode: effectiveMode, theme: 'gold' }));
  const bDmg = document.createElement('button');
  bDmg.type = 'button'; bDmg.className = 'btn-outline'; bDmg.style.flex = '1'; bDmg.textContent = '💥 Tirar daño en 3D';
  bDmg.addEventListener('click', () => rollDice3D({ dice: dmgInfo.diceList.map(d => ({ sides: d.sides, count: d.count })), modifier: dmgInfo.flatBonus || 0, label: `Daño · ${w.name}`, theme: pwaState.critMode ? 'crimson' : 'emerald' }));
  roll3dRow.append(bAtk, bDmg);
  diceRoot.append(steps, roll3dRow);

  return {
    diceSummary: `${atkText} / Daño ${dmgInfo.formula}`,
    modifiersLabel: [effectiveMode !== 'normal' ? effectiveMode : '', pwaState.critMode ? 'Crítico ×2' : '', ...appliedNotes].filter(Boolean).join(' · ')
  };
}

export function renderActiveMovePanel(c, onRerender) {
  const move = pwaState.selectedMove;
  const panel = $('#activeMovePanel');
  const choices = $('#turnChoicesPanel');
  if (!move) {
    panel.hidden = true;
    choices.hidden = false;
    return null;
  }

  panel.hidden = false;
  choices.hidden = true;

  $('#activeMoveCostBadge').textContent = move.costLabel || 'Acción';
  $('#activeMoveKicker').textContent = move.kind === 'attack' ? 'ATAQUE CON ARMA' : move.kind === 'spell' ? 'CONJURO' : 'MOVIMIENTO ELEGIDO';
  $('#activeMoveTitle').textContent = `${move.icon || '✦'} ${move.title}`;
  $('#activeMoveDesc').textContent = move.desc || '';

  const isAttack = move.kind === 'attack' && !!move.weapon;
  $('#activeMoveModsWrap').hidden = !isAttack;
  if (isAttack) {
    $$('.seg-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.rollMode === pwaState.rollMode));
    $('#critToggleBtn').classList.toggle('active', pwaState.critMode);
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
    summaryMeta = buildAttackDiceView(c, move, diceRoot);
  } else if (move.kind === 'spell') {
    const meta = getSpellMeta(move.spellName);
    const steps = document.createElement('div');
    steps.className = 'dice-steps';
    if (meta.attack) {
      steps.append(addSimpleBox('atk', 'ATAQUE CONJURO', `1×d20 ${signed(c.spells?.attack || 0)}`, 'Tirá 1×d20 y decile el resultado al DM'));
      summaryMeta.diceSummary = `1×d20 ${signed(c.spells?.attack || 0)}`;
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
    }
    if (steps.children.length) diceRoot.append(steps);
  } else if (move.kind === 'potion') {
    const info = analyzeDiceExpressions(['2d4+2']);
    const box = document.createElement('div');
    box.className = 'dice-box heal';
    box.innerHTML = `<span class="dice-box-label">DADOS DE CURACIÓN</span><div class="dice-formula-big">${info.formula}</div><div class="dice-pills-row"></div><span class="dice-box-sub">Tirá 2×d4 + 2 y decile el total al DM</span>`;
    box.querySelector('.dice-pills-row').append(renderDicePills(info.diceList, info.flatBonus));
    diceRoot.append(box);
    summaryMeta.diceSummary = '2d4+2 curación';
  } else if (move.standardId === 'std-hide') {
    const stealth = getSkillBonus(c, 'Sigilo') ?? getAbilityMod(c, 'Des');
    diceRoot.append(addSimpleBox('atk', 'PRUEBA DE SIGILO (CD 15)', `1×d20 ${signed(stealth)}`, 'Tirá 1×d20 físico y decile el número al DM'));
    summaryMeta.diceSummary = `1×d20 ${signed(stealth)} (CD 15)`;
  } else if (move.kind === 'movement') {
    diceRoot.append(addSimpleBox('neutral', 'DESPLAZAMIENTO', `${formatMeters(move.distanceMeters, true)} m`, 'Indicá al DM hacia dónde movés tu ficha en el mapa.'));
    summaryMeta.diceSummary = `${formatMeters(move.distanceMeters, true)} m`;
  } else {
    diceRoot.append(addSimpleBox('neutral', 'SIN TIRADA DE DADOS', move.preview || 'Efecto directo', 'Confirmá para avisar al DM y continuar tu turno.'));
  }

  const noteEl = $('#activeMoveNote');
  const mDesc = isAttack && move.weapon.mastery ? MASTERY_DESCRIPTIONS[normalizeText(move.weapon.mastery)] : '';
  noteEl.hidden = !mDesc;
  if (mDesc) noteEl.textContent = mDesc;
  const live = isLiveConnected();
  $('#activeMoveWaitingBox').hidden = !pwaState.waitingForDm;
  $('#sendMoveBtn').textContent = pwaState.waitingForDm ? '↻ Reenviar aviso al DM' : (live ? '📤 Enviar al DM (el DM anota el resultado)' : '✓ Marcar movimiento realizado');
  $('#continueTurnBtn').hidden = !pwaState.waitingForDm;
  return summaryMeta;
}
