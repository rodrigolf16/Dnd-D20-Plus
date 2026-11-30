import { canCastInCurrentForm, getSpellMeta } from '../../domain/combat/spell-rules.js';
import { byId, emitToast, getState, saveState } from '../store/encounter-store.js';
import { addLog } from './combat-log.js';
import { useCounter } from './class-actions.js';

function pushConditionOnce(c, cond) {
  if (!c) return;
  if (!Array.isArray(c.conditions)) c.conditions = [];
  if (!c.conditions.includes(cond)) c.conditions.push(cond);
}

function removeCondition(c, cond) {
  if (!c || !Array.isArray(c.conditions)) return;
  c.conditions = c.conditions.filter(x => x !== cond);
}

export function isSupportSpell(spellName) {
  const n = String(spellName || '').toLowerCase();
  const meta = getSpellMeta(n);
  if (meta.heal) return true;
  if (/gu[ií]a|bendici[oó]n|armadura de mago|zancada prodigiosa|ca[ií]da de pluma|buenas bayas|pasar sin rastro|resistencia|ayuda|protecci[oó]n|escudo de fe|hero[ií]smo|invisibilidad|volar|celeridad|restablecimiento/i.test(n)) {
    return true;
  }
  return false;
}

export function isOffensiveSpell(spellName) {
  const n = String(spellName || '').toLowerCase();
  const meta = getSpellMeta(n);
  if (isSupportSpell(n)) return false;
  if (meta.attack || meta.save || meta.autoHit) return true;
  if (meta.damage && !/bono/i.test(meta.dmgType || '')) return true;
  return /marca del cazador|maldici[oó]n|enmara[ñn]ar|dormir|fuego fe[eé]rico|oscuridad|silencio/i.test(n);
}

export function applyHelpInteraction(actor, target) {
  if (!actor || !target || actor.id === target.id) return false;
  const isAlly = actor.type === target.type;
  if (actor.turnState?.action) actor.turnState.action = false;
  if (isAlly) {
    pushConditionOnce(target, 'Ayudado (Ventaja)');
    addLog(actor.name, `ayuda a ${target.name}`, 'Ventaja en su próxima prueba de característica (PHB 2024 p. 362)', '🤝');
    emitToast(`🤝 ${actor.name} ayuda a ${target.name} (+Ventaja)`);
  } else {
    pushConditionOnce(target, 'Distraído (Ventaja vs él)');
    addLog(actor.name, `ayuda contra ${target.name}`, 'El próximo ataque aliado contra este objetivo tiene Ventaja (≤1,5 m)', '🤝');
    emitToast(`🤝 Ayuda contra ${target.name}: próximo ataque aliado con Ventaja`);
  }
  saveState('all');
  return true;
}

export function applyQuickBuffSpell(actor, target, spellName) {
  if (!actor || !target) return false;
  const formCheck = canCastInCurrentForm(actor, spellName);
  if (!formCheck.allowed) { emitToast(formCheck.reason); return false; }
  const meta = getSpellMeta(spellName);
  const actType = meta.type || 'action';
  if (['action', 'bonus', 'reaction'].includes(actType) && actor.turnState?.[actType]) {
    actor.turnState[actType] = false;
  }
  if (meta.concentration) {
    const prevTarget = actor.concentration?.targetId ? byId(actor.concentration.targetId) : null;
    if (prevTarget && /^gu[ií]a$/i.test(actor.concentration?.spell || '')) {
      removeCondition(prevTarget, 'Guía (+1d4)');
    }
    if (actor.concentration && /marca del cazador/i.test(actor.concentration.spell)) {
      actor.markedTargetId = null;
    }
    actor.concentration = { spell: spellName, targetId: target.id };
  }

  let condLabel = `${spellName}`;
  if (/^gu[ií]a$/i.test(spellName)) condLabel = 'Guía (+1d4)';
  else if (/^zancada prodigiosa$/i.test(spellName)) condLabel = 'Zancada prodigiosa (+3 m)';
  else if (/^armadura de mago$/i.test(spellName)) condLabel = 'Armadura de mago';
  else if (/^ca[ií]da de pluma$/i.test(spellName)) condLabel = 'Caída de pluma';
  else if (/^pasar sin rastro$/i.test(spellName)) condLabel = 'Pasar sin rastro (+10 Sigilo)';
  else if (/^bendici[oó]n$/i.test(spellName)) condLabel = 'Bendición (+1d4)';

  pushConditionOnce(target, condLabel);
  addLog(
    actor.name,
    `lanza ${spellName} sobre ${target.name}`,
    `${condLabel}${meta.concentration ? ' · Concentración' : ''}`,
    '✧'
  );
  saveState('all');
  emitToast(`✧ ${actor.name} lanzó ${spellName} sobre ${target.name}`);
  return true;
}

export function applyBardicInspirationInteraction(actor, target) {
  if (!actor || !target) return false;
  const cnt = useCounter('bardic-inspiration', actor);
  if (cnt && cnt.remaining <= 0) {
    emitToast('No quedan usos de Inspiración bárdica');
    return false;
  }
  if (cnt) cnt.remaining -= 1;
  if (actor.turnState?.bonus) actor.turnState.bonus = false;
  const die = (Number(actor.level) || 1) >= 10 ? '1d10' : (Number(actor.level) || 1) >= 5 ? '1d8' : '1d6';
  pushConditionOnce(target, `Inspiración bárdica (+${die})`);
  addLog(actor.name, `da Inspiración bárdica a ${target.name}`, `+${die} en prueba/ataque/salvación (Acción adicional)`, '🎵');
  saveState('all');
  emitToast(`🎵 ${target.name} recibe Inspiración bárdica (+${die})`);
  return true;
}

export function clearExpiredTargetBuffs(caster) {
  const prevTargetId = caster?.concentration?.targetId;
  if (!prevTargetId) return;
  const prevTarget = byId(prevTargetId);
  if (prevTarget && /^gu[ií]a$/i.test(caster.concentration?.spell || '')) {
    removeCondition(prevTarget, 'Guía (+1d4)');
  }
  void getState();
}
