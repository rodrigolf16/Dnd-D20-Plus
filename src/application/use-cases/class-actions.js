import { formatMeters } from '../../domain/shared/formatters.js';
import {
  getRageDamageBonus,
  hasMoonCircleForms,
  limitedUseKeyFor
} from '../../domain/combat/combatant-features.js';
import { getEffectiveAc, getEffectiveSpeed, getMoonCircleTempHp } from '../../domain/combat/condition-rules.js';
import { ensureUseCounters } from '../../domain/combat/combatant-lifecycle.js';
import { emitToast, getState, saveState, viewed } from '../store/encounter-store.js';
import { addLog } from './combat-log.js';
import { grantTempHp } from './hp-actions.js';

export function useCounter(key, c = viewed()) {
  if (!c) return null;
  ensureUseCounters(c);
  return c.limitedUses.find(item => item.key === key) || null;
}

export function spendFeatureUse(name, c = viewed()) {
  const key = limitedUseKeyFor(name);
  if (!key) return true;
  const counter = useCounter(key, c);
  if (!counter) return true;
  if (counter.remaining <= 0) return false;
  counter.remaining -= 1;
  saveState('uses');
  return true;
}

export function toggleRage(c = viewed()) {
  if (c.raging) {
    c.raging = false;
    addLog(c.name, 'termina su Furia', 'Bonificador desactivado', '◌');
    saveState('all');
    emitToast(`${c.name} termina su Furia`);
    return;
  }
  if (!c.turnState.bonus) { emitToast('Ya gastó su Acción adicional este turno'); return; }
  const counter = useCounter('rage', c);
  if (counter && counter.remaining <= 0) { emitToast('No quedan usos de Furia'); return; }
  if (counter) counter.remaining -= 1;
  c.raging = true;
  c.concentration = null;
  c.turnState.bonus = false;
  addLog(c.name, 'entra en Furia (10 min)', `+${getRageDamageBonus(c)} daño CaC FUE, resistencia física y Ventaja FUE (sin conjuros, p. 51)`, '🔥');
  saveState('all');
  emitToast(`${c.name} entra en Furia (+${getRageDamageBonus(c)} daño)`);
}

export function toggleLargeForm(c = viewed()) {
  const state = getState();
  if (c.largeFormActive) {
    c.largeFormActive = false;
    if (state.map?.tokens?.[c.id]) state.map.tokens[c.id].size = 1;
    addLog(c.name, 'termina Forma grande', 'Vuelve a tamaño Mediano (1×1)', '◌');
    saveState('all');
    emitToast(`${c.name} vuelve a tamaño Mediano`);
    return;
  }
  if (!c.turnState.bonus) { emitToast('Forma grande requiere Acción adicional (p. 192)'); return; }
  const counter = useCounter('large-form', c);
  if (counter && counter.remaining <= 0) { emitToast('Ya usaste Forma grande (1/descanso largo)'); return; }
  if (counter) counter.remaining -= 1;
  c.largeFormActive = true;
  c.turnState.bonus = false;
  c.turnMovement = Math.round(((c.turnMovement || 0) + 3) * 10) / 10;
  if (state.map?.tokens?.[c.id]) state.map.tokens[c.id].size = 2;
  addLog(c.name, 'activa Forma grande (10 min)', 'Talla Grande (2×2 en mapa), +3 m velocidad y Ventaja en pruebas FUE (p. 192)', '⬆');
  saveState('all');
  emitToast(`${c.name} es Grande (2×2 en el mapa, +3 m vel.)`);
}

export function toggleWildShape(c = viewed()) {
  if (c.wildShaped) {
    c.wildShaped = false;
    addLog(c.name, 'vuelve de Forma salvaje', `CA actual: ${getEffectiveAc(c)}`, '◌');
    saveState('all');
    emitToast(`${c.name} sale de Forma salvaje`);
    return;
  }
  if (!c.turnState.bonus) { emitToast('Forma salvaje requiere Acción adicional'); return; }
  const counter = useCounter('wild-shape', c);
  if (counter && counter.remaining <= 0) { emitToast('No quedan usos de Forma salvaje'); return; }
  if (counter) counter.remaining -= 1;
  c.wildShaped = true;
  c.turnState.bonus = false;
  const moonTemp = getMoonCircleTempHp(c);
  if (moonTemp > 0) grantTempHp(c, moonTemp, 'Formas del círculo (3×nivel, p. 97)');
  addLog(c.name, 'entra en Forma salvaje', hasMoonCircleForms(c) ? `Círculo de la Luna: ${moonTemp} PG temp, CA mín. ${getEffectiveAc(c)} y conjuros lunares` : 'Forma de bestia activa', '🐺');
  saveState('all');
  emitToast(`${c.name} en Forma salvaje (CA ${getEffectiveAc(c)})`);
}

export function activateSteadyAim(c = viewed()) {
  if (!c.turnState.bonus) { emitToast('Ya gastó su Acción adicional este turno'); return; }
  if (c.turnMoved) { emitToast('Puntería certera requiere no haberse movido este turno'); return; }
  c.turnState.bonus = false;
  c.turnMovement = 0;
  c.turnState.movement = false;
  c.steadyAimActive = true;
  addLog(c.name, 'usa Puntería certera', 'Velocidad 0 m este turno · Ventaja en su próximo ataque', '◎');
  saveState('all');
  emitToast('Puntería certera activa');
}

export function toggleFreeObjectInteraction(c = viewed()) {
  if (!c?.turnState) return;
  c.turnState.freeObject = !c.turnState.freeObject;
  addLog(c.name, c.turnState.freeObject ? 'restaura interacción gratuita' : 'usa interacción gratuita de objeto', 'PHB 2024 (p. 20): 1 objeto gratis / turno', '🖐');
  saveState('all');
}

export function resolveStandardAction(act, onOpenActionModal) {
  const c = viewed();
  if (!c.turnState.action) { emitToast('Ya gastó su Acción este turno'); return; }
  if (act.id === 'std-hide') {
    onOpenActionModal({ name: 'Esconderse (Sigilo)', kind: 'action', isHide: true });
    return;
  }
  if (['std-search', 'std-study', 'std-influence'].includes(act.id)) {
    onOpenActionModal({ name: act.name, kind: 'action', standardDiceId: act.id, customDesc: act.short });
    return;
  }
  c.turnState.action = false;
  const speed = getEffectiveSpeed(c, getState()?.round || 1);
  if (act.id === 'std-dash') {
    c.turnMovement = Math.round((c.turnMovement + speed) * 10) / 10;
    c.turnState.movement = c.turnMovement > 0;
    addLog(c.name, 'usa Correr', `Suma +${formatMeters(speed)} m · quedan ${formatMeters(c.turnMovement)} m`, '⚡');
    emitToast(`Correr: +${formatMeters(speed)} m`);
  } else if (act.id === 'std-disengage') {
    if (!c.conditions.includes('Destrabado')) c.conditions.push('Destrabado');
    addLog(c.name, 'usa Destrabarse', 'Sin ataques de oportunidad este turno', '↺');
    emitToast(`${c.name} se destraba`);
  } else if (act.id === 'std-dodge') {
    if (!c.conditions.includes('Esquivando')) c.conditions.push('Esquivando');
    addLog(c.name, 'usa Esquivar', 'Desventaja en ataques contra ti y Ventaja en salv. DES', '⛨');
    emitToast(`${c.name} está Esquivando`);
  } else if (act.id === 'std-ready') {
    if (!c.conditions.includes('Preparando acción')) c.conditions.push('Preparando acción');
    addLog(c.name, 'prepara una acción', 'Ejecutará con su Reacción al cumplirse el desencadenante', '⧗');
    emitToast(`${c.name} prepara una acción`);
  } else {
    addLog(c.name, act.name, act.short, act.icon);
    emitToast(`${act.name} registrada`);
  }
  saveState('all');
}

export function cancelHuntersMark(c = viewed()) {
  c.markedTargetId = null;
  if (c.concentration && /marca del cazador/i.test(c.concentration.spell)) c.concentration = null;
  addLog(c.name, 'suelta Marca del cazador', 'Concentración finalizada', '◌');
  saveState('all');
  emitToast('Marca del cazador retirada');
}

export function addCustomAction({ name, kind, dice, description }) {
  const c = viewed();
  c.customActions.push({ id: `custom-${Date.now()}`, name, kind, dice, description });
  saveState('actions');
  emitToast(`Acción «${name}» guardada`);
}

export function addLimitedUseCounter({ name, max, reset }) {
  const c = viewed();
  ensureUseCounters(c);
  c.limitedUses.push({ key: `custom-${Date.now()}`, name, max, remaining: max, reset, custom: true });
  saveState('uses');
  emitToast(`Contador «${name}» añadido`);
}
