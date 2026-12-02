import { formatMeters, signed } from '../../domain/shared/formatters.js';
import { getAbilityMod, getSkillBonus } from '../../domain/combat/combatant-stats.js';
import {
  canCastInCurrentForm,
  canSpendSpellSlotThisTurn,
  computeUpcastFormula,
  getSpellMeta,
  spellActionType
} from '../../domain/combat/spell-rules.js';
import { getEffectiveSpeed } from '../../domain/combat/condition-rules.js';
import { byId, emitToast, getState, saveState } from '../store/encounter-store.js';
import { addLog } from './combat-log.js';
import { adjustHp } from './hp-actions.js';
import { spendFeatureUse, useCounter } from './class-actions.js';
import { requestSavingThrow } from './save-prompt-actions.js';
import { resolveUnarmedAction } from './unarmed-resolver.js';

export { resolveUnarmedAction };

export function resolveHuntersMarkAction({ c, target, slotKey }) {
  if (!target) { emitToast('Selecciona un objetivo'); return false; }
  const formCheck = canCastInCurrentForm(c, 'Marca del cazador');
  if (!formCheck.allowed) { emitToast(formCheck.reason); return false; }

  const oldTarget = c.markedTargetId ? byId(c.markedTargetId) : null;
  const isTransfer = Boolean(oldTarget && oldTarget.hp <= 0);
  const isFree = isTransfer || slotKey === 'free-hunters-mark' || ['none', 'ritual', 'cantrip'].includes(slotKey);
  const slotCheck = canSpendSpellSlotThisTurn(c, { isFreeCast: isFree });
  if (!slotCheck.allowed) { emitToast(slotCheck.reason); return false; }

  if (!isTransfer && slotKey && !['none', 'ritual', 'cantrip'].includes(slotKey)) {
    const counter = useCounter(slotKey, c);
    if (counter && counter.remaining > 0) counter.remaining -= 1;
    if (/^spell-slot-/.test(slotKey)) c.turnSpellSlotSpent = true;
  }
  c.markedTargetId = target.id;
  c.concentration = { spell: 'Marca del cazador', targetId: target.id };
  c.turnState.bonus = false;
  addLog(c.name, isTransfer ? 'traslada Marca del cazador' : 'lanza Marca del cazador', `${target.name} marcado (+1d6 fuerza en ataques con arma)`, '◎');
  saveState('all');
  emitToast(`${target.name} marcado (+1d6 fuerza)`);
  return true;
}

export function resolveHealingPotionAction({ c, target, healRaw }) {
  c.turnState.bonus = false;
  const recipient = target || c;
  const healVal = healRaw !== '' && Number.isFinite(Number(healRaw)) ? Math.max(0, Number(healRaw)) : null;
  if (healVal !== null && healVal > 0) {
    adjustHp(recipient, healVal, `Poción de curación (${c.name} · 2d4+2 físico)`);
  } else {
    addLog(c.name, 'usa Poción de curación', `${recipient.name} · 2d4+2 (sin resultado anotado)`, '✚');
    saveState('all');
    emitToast('Poción registrada');
  }
  return true;
}

export function resolveHideAction({ c, d20Raw }) {
  c.turnState.action = false;
  const stealth = getSkillBonus(c, 'Sigilo') ?? getAbilityMod(c, 'Des');
  if (d20Raw !== '' && Number.isFinite(Number(d20Raw))) {
    const d20 = Number(d20Raw);
    const total = d20 + stealth;
    if (total >= 15) {
      c.stealthDc = total;
      if (!c.conditions.includes('Invisible')) c.conditions.push('Invisible');
    }
    addLog(c.name, 'intenta Esconderse', `d20 (${d20}) ${signed(stealth)} = ${total} vs CD 15 (${total >= 15 ? `Invisible · CD Perc. ${total}` : 'Falla'})`, '◐');
    emitToast(`Sigilo ${total} (${total >= 15 ? `Invisible · CD ${total}` : 'No oculto'})`);
  } else {
    addLog(c.name, 'intenta Esconderse', `1d20${signed(stealth)} vs CD 15 (p. 367)`, '◐');
    emitToast('Esconderse registrado');
  }
  saveState('all');
  return true;
}

export function resolveCunningAction({ c, choice, d20Raw }) {
  c.turnState.bonus = false;
  const speed = getEffectiveSpeed(c, getState()?.round || 1);
  if (choice === 'dash') {
    c.turnMovement = Math.round((c.turnMovement + speed) * 10) / 10;
    c.turnState.movement = c.turnMovement > 0;
    addLog(c.name, 'usa Acción astuta: Correr', `+${formatMeters(speed)} m (${formatMeters(c.turnMovement)} m restantes)`, '⚡');
    emitToast(`Correr: +${formatMeters(speed)} m`);
  } else if (choice === 'disengage') {
    if (!c.conditions.includes('Destrabado')) c.conditions.push('Destrabado');
    addLog(c.name, 'usa Acción astuta: Destrabarse', 'Sin ataques de oportunidad este turno', '↺');
    emitToast(`${c.name} se destraba`);
  } else {
    const stealth = getSkillBonus(c, 'Sigilo') ?? getAbilityMod(c, 'Des');
    if (d20Raw !== '' && Number.isFinite(Number(d20Raw))) {
      const d20 = Number(d20Raw);
      const total = d20 + stealth;
      if (total >= 15) {
        c.stealthDc = total;
        if (!c.conditions.includes('Invisible')) c.conditions.push('Invisible');
      }
      addLog(c.name, 'usa Acción astuta: Esconderse', `d20 (${d20}) ${signed(stealth)} = ${total} vs CD 15`, '◐');
    } else {
      addLog(c.name, 'usa Acción astuta: Esconderse', `1d20${signed(stealth)} vs CD 15`, '◐');
    }
    emitToast('Acción astuta registrada');
  }
  saveState('all');
  return true;
}

export function resolveSpellAction({ c, name, target, slotKey, castLevel = null, d20Raw = '', valRaw = '' }) {
  const formCheck = canCastInCurrentForm(c, name);
  if (!formCheck.allowed) { emitToast(formCheck.reason); return false; }

  const meta = getSpellMeta(name);
  const actType = spellActionType(name, c);
  const isCantrip = meta.level === 0 || slotKey === 'cantrip';
  const isSlotSpend = Boolean(slotKey && /^spell-slot-/.test(slotKey));
  const slotCheck = canSpendSpellSlotThisTurn(c, { isCantrip, isFreeCast: !isSlotSpend });
  if (!slotCheck.allowed) { emitToast(slotCheck.reason); return false; }

  let slotText = isCantrip ? 'Truco' : 'Uso gratuito';
  const resolvedLevel = castLevel || (slotKey?.match(/^spell-slot-(\d+)$/)?.[1] ? Number(slotKey.match(/^spell-slot-(\d+)$/)[1]) : meta.level);
  if (slotKey && !['cantrip', 'ritual', 'none'].includes(slotKey)) {
    const counter = useCounter(slotKey, c);
    if (counter && counter.remaining > 0) {
      counter.remaining -= 1;
      slotText = counter.name;
    }
    if (isSlotSpend) c.turnSpellSlotSpent = true;
  } else if (slotKey === 'ritual') slotText = 'Ritual';

  if (['action', 'bonus', 'reaction'].includes(actType)) c.turnState[actType] = false;
  if (/^escudo$/i.test(name) && !c.conditions.includes('Escudo (+5 CA)')) c.conditions.push('Escudo (+5 CA)');
  if (/^gu[ií]a$/i.test(name) && target && !target.conditions.includes('Guía (+1d4)')) target.conditions.push('Guía (+1d4)');
  if (meta.concentration) {
    if (c.concentration && /marca del cazador/i.test(c.concentration.spell)) c.markedTargetId = null;
    c.concentration = { spell: name, targetId: target?.id || null };
  }

  const formula = computeUpcastFormula(meta, resolvedLevel);
  const bits = [target ? target.name : null, slotText, formula ? `Dados: ${formula}` : null, meta.concentration ? 'Concentración' : null];
  if (d20Raw !== '' && Number.isFinite(Number(d20Raw))) {
    const d20 = Number(d20Raw);
    bits.push(`Ataque d20 (${d20})${signed(c.spells?.attack || 0)} = ${d20 + (c.spells?.attack || 0)}`);
  }
  if (valRaw !== '' && Number.isFinite(Number(valRaw))) {
    const val = Math.max(0, Number(valRaw));
    if (meta.heal) { adjustHp(target || c, val, `${name} (${c.name})`); return true; }
    const isBuffDice = /bono/i.test(meta.dmgType || '');
    if (meta.damage && !isBuffDice && target && val > 0) {
      bits.push(`Daño físico: ${val}`);
      addLog(c.name, `lanza ${name}`, bits.filter(Boolean).join(' · '), '✧');
      adjustHp(target, -val, `${name} (${c.name})`, { damageType: meta.dmgType || '', killerName: c.name });
      return true;
    }
    bits.push(`Resultado físico: ${val}`);
  }

  addLog(c.name, `lanza ${name}`, bits.filter(Boolean).join(' · '), '✧');
  if (meta.save && target) {
    requestSavingThrow({
      target,
      ability: meta.save,
      dc: c.spells?.saveDc || 13,
      sourceName: `${name} (${c.name})`,
      effectNote: meta.desc || ''
    });
    return true;
  }
  saveState('all');
  emitToast(`${name} registrado`);
  return true;
}

export function resolveGenericAction({ c, name, kind, customDice, resRaw }) {
  spendFeatureUse(name, c);
  if (['action', 'bonus', 'reaction'].includes(kind)) c.turnState[kind] = false;
  const detail = resRaw !== ''
    ? `Resultado físico: ${resRaw}${customDice ? ` (${customDice})` : ''}`
    : (customDice ? `Dados físicos: ${customDice}` : 'Actividad registrada');
  addLog(c.name, name, detail, '✦');
  saveState('all');
  emitToast(`${name} registrada`);
  return true;
}
