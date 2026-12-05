import { STANDARD_ACTIONS } from '../../data/rules/actions.js';
import { formatMeters } from '../../domain/shared/formatters.js';
import { getUnarmedSaveDc } from '../../domain/combat/attack-rules.js';
import { isLightWeapon } from '../../domain/combat/combatant-features.js';
import { getEffectiveSpeed } from '../../domain/combat/condition-rules.js';
import { getSpellMeta, getSpellSlotEntries, spellActionType } from '../../domain/combat/spell-rules.js';
import { emitToast, getState, saveState } from '../store/encounter-store.js';
import { addLog } from './combat-log.js';
import {
  activateSteadyAim,
  spendFeatureUse,
  toggleLargeForm,
  toggleRage,
  toggleWildShape,
  useCounter
} from './class-actions.js';
import { requestSavingThrow } from './save-prompt-actions.js';

function pushCondition(c, label) {
  if (!Array.isArray(c.conditions)) c.conditions = [];
  if (!c.conditions.includes(label)) c.conditions.push(label);
}

function spendLowestSpellSlot(c, minLevel) {
  const slot = getSpellSlotEntries(c)
    .filter(s => s.level >= minLevel)
    .map(s => ({ ...s, counter: useCounter(s.key, c) }))
    .find(s => s.counter && s.counter.remaining > 0);
  if (!slot) return null;
  slot.counter.remaining -= 1;
  c.turnSpellSlotSpent = true;
  return slot.level;
}

function applyAttackModifiers(c, mods = {}) {
  if (mods.reckless) c.turnRecklessActive = true;
  if (mods.steadyAim) c.steadyAimActive = false;
  if (mods.dreadfulStrike) { c.turnDreadUsed = true; spendFeatureUse('Emboscador pavoroso', c); }
  if (mods.sneakAttack) c.turnSneakUsed = true;
  if (mods.frenzy) c.turnFrenzyUsed = true;
  if (mods.firesBurn) { c.turnFiresBurnUsed = true; spendFeatureUse('Abrasión del fuego', c); }
}

function executeMobileAttack(c, act, target) {
  const mode = act.attackMode || 'normal';
  if (mode === 'opportunity') {
    c.turnState.reaction = false;
  } else if (mode === 'offhand') {
    c.turnState.bonus = false;
    c.turnOffhandUsed = true;
  } else if (mode === 'nick') {
    c.turnNickUsed = true;
  } else {
    const weapon = (c.weapons || []).find(w => w.name === act.weaponName);
    if (weapon && isLightWeapon(weapon)) c.turnLightAttackMade = true;
    const left = Math.max(0, (c.turnAttacksRemaining ?? 1) - 1);
    c.turnAttacksRemaining = left;
    c.turnBaseAttackMade = true;
    c.attackSequenceOpen = left > 0;
    c.turnState.action = false;
  }
  applyAttackModifiers(c, act.classMods);
  const note = [act.diceSummary, act.modifiersLabel].filter(Boolean).join(' · ') || 'Ejecutado desde celular';
  addLog(c.name, `${act.title}${target ? ` → ${target.name}` : ''}`, note, '⚔');
}

function executeMobileSpell(c, act, target) {
  const spellName = act.spellName || act.title;
  const meta = getSpellMeta(spellName);
  const actType = act.resourceKind || spellActionType(spellName, c);
  if (actType === 'reaction') c.turnState.reaction = false;
  else if (actType === 'bonus') c.turnState.bonus = false;
  else {
    c.turnState.action = false;
    c.turnAttacksRemaining = 0;
    c.attackSequenceOpen = false;
  }

  let slotNote = meta.level === 0 ? 'Truco' : `Nv.${meta.level}`;
  if (meta.level > 0) {
    const spentLvl = spendLowestSpellSlot(c, meta.level);
    slotNote = spentLvl ? `Espacio Nv.${spentLvl} gastado` : `Nv.${meta.level} (sin espacios)`;
  }
  if (meta.concentration) c.concentration = { spell: spellName, targetId: target?.id || null };
  if (/^escudo$/i.test(spellName)) pushCondition(c, 'Escudo (+5 CA)');
  if (/^gu[ií]a$/i.test(spellName)) pushCondition(c, 'Guía (+1d4)');

  const detail = [slotNote, act.diceSummary].filter(Boolean).join(' · ');
  addLog(c.name, `lanza ${spellName}${target ? ` → ${target.name}` : ''}`, detail, '✧');

  if (meta.save && target) {
    requestSavingThrow({
      target,
      ability: meta.save,
      dc: c.spells?.saveDc || 13,
      sourceName: `${spellName} (${c.name})`,
      effectNote: meta.desc || ''
    });
  }
}

function executeMobileStandard(c, act, target) {
  const sid = act.standardId || act.moveId || '';
  if (sid.startsWith('unarmed-')) {
    const left = Math.max(0, (c.turnAttacksRemaining ?? 1) - 1);
    c.turnAttacksRemaining = left;
    c.turnBaseAttackMade = true;
    c.attackSequenceOpen = left > 0;
    c.turnState.action = false;
    const mode = sid.replace('unarmed-', '');
    const dc = getUnarmedSaveDc(c);
    addLog(c.name, `${act.title}${target ? ` → ${target.name}` : ''}`, mode === 'damage' ? 'Sin armas' : `Salv. FUE/DES CD ${dc}`, '👊');
    if (target && (mode === 'grapple' || mode === 'shove')) {
      requestSavingThrow({
        target,
        ability: 'Fue',
        dc,
        sourceName: `${act.title} (${c.name})`,
        effectNote: mode === 'grapple' ? 'Si falla queda Agarrado (FUE o DES)' : 'Si falla es Empujado 1,5 m o Derribado (FUE o DES)'
      });
    }
    return;
  }

  c.turnState.action = false;
  c.turnAttacksRemaining = 0;
  c.attackSequenceOpen = false;
  const speed = getEffectiveSpeed(c, getState()?.round || 1);
  if (sid === 'std-dash') {
    c.turnMovement = Math.round(((c.turnMovement ?? 0) + speed) * 10) / 10;
    c.turnState.movement = c.turnMovement > 0;
    addLog(c.name, 'usa Correr', `+${formatMeters(speed)} m · quedan ${formatMeters(c.turnMovement)} m`, '⚡');
  } else if (sid === 'std-disengage') {
    pushCondition(c, 'Destrabado');
    addLog(c.name, 'usa Destrabarse', 'Sin ataques de oportunidad este turno', '↺');
  } else if (sid === 'std-dodge') {
    pushCondition(c, 'Esquivando');
    addLog(c.name, 'usa Esquivar', 'Desventaja en ataques contra vos y Ventaja en salv. DES', '⛨');
  } else if (sid === 'std-ready') {
    pushCondition(c, 'Preparando acción');
    addLog(c.name, 'prepara una acción', 'Usa tu Reacción al cumplirse el desencadenante', '⧗');
  } else {
    const std = STANDARD_ACTIONS.find(s => s.id === sid);
    addLog(c.name, std?.name || act.title, act.diceSummary || std?.short || 'Ejecutada desde celular', std?.icon || '📖');
  }
}

export function executeMobilePlayerAction(c, act, target = null) {
  if (!c?.turnState || !act) return false;

  if (act.kind === 'rage') { toggleRage(c); return true; }
  if (act.kind === 'steadyAim') { activateSteadyAim(c); return true; }
  if (act.moveId === 'bonus-large-form') { toggleLargeForm(c); return true; }
  if (act.moveId === 'bonus-wildshape') { toggleWildShape(c); return true; }

  if (act.kind === 'attack') {
    executeMobileAttack(c, act, target);
  } else if (act.kind === 'movement') {
    const dist = Number(act.distanceMeters) || 0;
    const rem = Math.max(0, Math.round(((c.turnMovement ?? c.speed ?? 9) - dist) * 10) / 10);
    c.turnMovement = rem;
    c.turnState.movement = rem > 0;
    c.turnMoved = true;
    addLog(c.name, `se desplaza ${formatMeters(dist, true)} m`, `Quedan ${formatMeters(rem, true)} m`, '⌁');
  } else if (act.kind === 'spell') {
    executeMobileSpell(c, act, target);
  } else if (act.kind === 'mark') {
    c.turnState.bonus = false;
    c.markedTargetId = target?.id || null;
    c.concentration = { spell: 'Marca del cazador', targetId: target?.id || null };
    const free = useCounter('free-hunters-mark', c);
    if (free && free.remaining > 0) free.remaining -= 1;
    else spendLowestSpellSlot(c, 1);
    addLog(c.name, `marca con Marca del cazador${target ? ` → ${target.name}` : ''}`, '+1d6 fuerza por golpe · Concentración', '◎');
  } else if (act.kind === 'potion') {
    c.turnState.bonus = false;
    addLog(c.name, 'toma Poción de curación', act.diceSummary || '2d4 + 2 PG', '✚');
  } else if (act.kind === 'cunning') {
    c.turnState.bonus = false;
    addLog(c.name, 'usa Acción astuta', 'Correr / Destrabarse / Esconderse', '◈');
  } else if (act.kind === 'standard') {
    executeMobileStandard(c, act, target);
  } else {
    const rk = act.resourceKind || 'action';
    if (rk === 'bonus') c.turnState.bonus = false;
    else if (rk === 'reaction') c.turnState.reaction = false;
    else if (rk === 'action') { c.turnState.action = false; c.turnAttacksRemaining = 0; c.attackSequenceOpen = false; }
    spendFeatureUse(act.title, c);
    addLog(c.name, `${act.title}${target ? ` → ${target.name}` : ''}`, act.diceSummary || 'Ejecutada desde celular', '✦');
  }

  saveState('all');
  emitToast(`✓ ${c.name}: ${act.title}${target ? ` → ${target.name}` : ''}`);
  return true;
}
