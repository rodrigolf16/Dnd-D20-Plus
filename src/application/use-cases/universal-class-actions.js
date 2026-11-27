import { formatMeters } from '../../domain/shared/formatters.js';
import { getLevel } from '../../domain/combat/combatant-stats.js';
import { getEffectiveSpeed } from '../../domain/combat/condition-rules.js';
import { emitToast, getState, saveState } from '../store/encounter-store.js';
import { addLog } from './combat-log.js';
import { adjustHp } from './hp-actions.js';
import { useCounter } from './class-actions.js';

export function executeUniversalClassAction(c, actionDef, opts = {}) {
  if (!c || !actionDef) return false;
  const ts = c.turnState || {};
  if (actionDef.cost === 'action' && !ts.action) { emitToast('Ya gastaste tu Acción este turno'); return false; }
  if (actionDef.cost === 'bonus' && !ts.bonus) { emitToast('Ya gastaste tu Acción adicional este turno'); return false; }
  if (actionDef.cost === 'reaction' && !ts.reaction) { emitToast('Ya gastaste tu Reacción este turno'); return false; }

  const counter = actionDef.counterKey ? useCounter(actionDef.counterKey, c) : null;
  if (counter && counter.remaining <= 0) { emitToast(`No quedan usos de ${actionDef.name}`); return false; }

  const spend = (amt = 1) => { if (counter) counter.remaining = Math.max(0, counter.remaining - amt); };
  const spendTurnCost = () => { if (['action', 'bonus', 'reaction'].includes(actionDef.cost)) ts[actionDef.cost] = false; };
  const lvl = getLevel(c);

  if (actionDef.id === 'cls-action-surge') {
    spend(1);
    ts.action = true;
    c.turnAttacksRemaining = (c.turnAttacksRemaining || 0) + (c.turnMaxAttacks || 1);
    addLog(c.name, 'usa Acción súbita (Guerrero)', `¡Acción extra disponible! (${c.turnAttacksRemaining} ataques posibles · no para Magia, p. 114)`, '⚡');
    emitToast(`⚡ ${c.name}: Acción súbita (+1 Acción extra)`);
    saveState('all');
    return true;
  }

  if (actionDef.id === 'cls-second-wind') {
    spend(1);
    spendTurnCost();
    const heal = Number.isFinite(Number(opts.amount)) ? Number(opts.amount) : (1 + Math.floor(Math.random() * 10) + lvl);
    adjustHp(c, heal, `Tomar aliento (1d10+${lvl})`);
    emitToast(`💨 Tomar aliento: +${heal} PG`);
    return true;
  }

  if (actionDef.id === 'cls-lay-on-hands') {
    const avail = counter?.remaining || 0;
    const req = Number.isFinite(Number(opts.amount)) ? Number(opts.amount) : Math.min(avail, 10);
    const spent = Math.max(1, Math.min(avail, req));
    spend(spent);
    spendTurnCost();
    adjustHp(opts.target || c, spent, `Imposición de manos (${c.name} · quedan ${counter?.remaining ?? 0} PG)`);
    return true;
  }

  if (actionDef.id === 'cls-patient-defense') {
    spendTurnCost();
    if (!c.conditions.includes('Destrabado')) c.conditions.push('Destrabado');
    if (opts.spendFocus && useCounter('focus-points', c)?.remaining > 0) {
      useCounter('focus-points', c).remaining -= 1;
      if (!c.conditions.includes('Esquivando')) c.conditions.push('Esquivando');
    }
    addLog(c.name, 'usa Defensa paciente (Monje)', c.conditions.includes('Esquivando') ? 'Destrabado + Esquivando (1 PC)' : 'Destrabado (gratis)', '🛡');
    saveState('all');
    emitToast(`${c.name}: Defensa paciente activa`);
    return true;
  }

  if (actionDef.id === 'cls-step-wind') {
    spendTurnCost();
    const spd = getEffectiveSpeed(c, getState()?.round || 1);
    c.turnMovement = Math.round(((c.turnMovement || 0) + spd) * 10) / 10;
    ts.movement = c.turnMovement > 0;
    addLog(c.name, 'usa Paso del viento (Monje)', `+${formatMeters(spd)} m (${formatMeters(c.turnMovement)} m restantes)`, '💨');
    saveState('all');
    emitToast(`Paso del viento: +${formatMeters(spd)} m`);
    return true;
  }

  if (actionDef.id === 'cls-innate-sorcery') {
    spend(1);
    spendTurnCost();
    if (!c.conditions.includes('Hechicería innata (+1 CD, Ventaja)')) c.conditions.push('Hechicería innata (+1 CD, Ventaja)');
    addLog(c.name, 'activa Hechicería innata (1 min)', '+1 CD de conjuros y Ventaja en ataques de conjuro (p. 122)', '🔥');
    saveState('all');
    emitToast('🔥 Hechicería innata activa (+1 CD y Ventaja)');
    return true;
  }

  spend(1);
  spendTurnCost();
  addLog(c.name, `usa ${actionDef.name}`, actionDef.short, actionDef.icon || '✦');
  saveState('all');
  emitToast(`${actionDef.name} activada`);
  return true;
}
