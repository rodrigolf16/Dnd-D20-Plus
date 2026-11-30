import {
  applyTempHpRule,
  computeDamageApplication,
  getConditionMeta,
  getEffectiveSpeed,
  isIncapacitated,
  resolveDeathSaveRoll
} from '../../domain/combat/condition-rules.js';
import { emitEnemyDefeated, emitToast, getState, saveState } from '../store/encounter-store.js';
import { addLog } from './combat-log.js';

function addCond(c, name) {
  if (!Array.isArray(c.conditions)) c.conditions = [];
  if (!c.conditions.includes(name)) c.conditions.push(name);
}

function removeCond(c, name) {
  if (!Array.isArray(c.conditions)) return;
  c.conditions = c.conditions.filter(x => x !== name);
}

export function adjustHp(c, delta, reason = '', opts = {}) {
  if (!c) return null;
  const state = getState();
  if (delta < 0) {
    const prevHpBeforeHit = Number(c.hp) || 0;
    const rawDmg = Math.abs(delta);
    const res = computeDamageApplication(c, rawDmg, opts);
    c.hp = res.newHp;
    c.tempHp = res.newTempHp;

    if (res.deathSaveFailuresAdded > 0) {
      c.deathSaves = c.deathSaves || { successes: 0, failures: 0, stable: false };
      c.deathSaves.failures = Math.min(3, (c.deathSaves.failures || 0) + res.deathSaveFailuresAdded);
      c.deathSaves.stable = false;
      if (c.deathSaves.failures >= 3) c.defeated = true;
    }

    const justDefeatedEnemy = c.type === 'enemy' && prevHpBeforeHit > 0 && c.hp <= 0;
    if (c.type === 'enemy' && c.hp <= 0) c.defeated = true;
    if (c.type !== 'enemy' && c.hp <= 0) {
      addCond(c, 'Inconsciente');
      addCond(c, 'Derribado');
      if (res.instantDeath) {
        c.deathSaves = { successes: 0, failures: 3, stable: false };
        c.defeated = true;
      }
    }
    if (res.knockedOut) {
      addCond(c, 'Inconsciente');
      if (c.type === 'enemy') c.defeated = true;
    }

    let extra = `${c.hp}/${c.maxHp} PG${c.tempHp ? ` (+${c.tempHp} temp)` : ''}`;
    if (res.modifierNote) extra = `${res.modifierNote} · ${extra}`;
    if (res.tempAbsorbed > 0) extra = `PG temp absorben ${res.tempAbsorbed} · ${extra}`;

    if (c.concentration && (c.hp <= 0 || isIncapacitated(c))) {
      extra += ` · Pierde concentración (${c.concentration.spell})`;
      c.concentration = null;
      c.markedTargetId = null;
    } else if (res.concentrationDc > 0) {
      extra += ` · ¡Salv. CON CD ${res.concentrationDc} (${c.concentration.spell})!`;
    }

    if (res.instantDeath) {
      extra += ' · ¡MUERTE INSTANTÁNEA (daño sobrante ≥ PG máx.)!';
      emitToast(`☠ ${c.name}: muerte instantánea`);
    } else if (res.knockedOut) {
      extra += ' · Noqueado (1 PG, Inconsciente)';
      emitToast(`${c.name} queda Noqueado (1 PG)`);
    } else if (res.concentrationDc > 0) {
      emitToast(`${c.name} -${res.effectiveDamage} PG · Salv. CON CD ${res.concentrationDc}`);
    } else if (c.hp === 0) {
      emitToast(`${c.name} cae a 0 PG${c.type !== 'enemy' ? ' (Inconsciente · Salv. muerte)' : ''}`);
    } else {
      emitToast(`${c.name}: -${res.effectiveDamage} PG (${c.hp}/${c.maxHp})`);
    }

    addLog(c.name, `recibe ${res.effectiveDamage} de daño`, `${reason ? `${reason} · ` : ''}${extra}`, '✕');
    saveState('all');
    if (justDefeatedEnemy) {
      emitEnemyDefeated({
        enemyId: c.id,
        enemyName: c.name,
        killerName: opts.killerName || (reason.match(/\(([^)]+)\)/)?.[1]) || 'el grupo'
      });
    }
    return res;
  }

  if (delta > 0) {
    const prev = c.hp;
    const next = Math.min(c.maxHp, prev + Math.floor(delta));
    c.hp = next;
    const diff = next - prev;
    if (prev <= 0 && next > 0) {
      c.defeated = false;
      c.deathSaves = { successes: 0, failures: 0, stable: false };
      removeCond(c, 'Inconsciente');
    }
    if (diff > 0) {
      addLog(c.name, `recupera ${diff} PG`, `${reason ? `${reason} · ` : ''}${next}/${c.maxHp} PG`, '✚');
      emitToast(`${c.name}: +${diff} PG (${next}/${c.maxHp})`);
      saveState('all');
    }
    return { healed: diff, newHp: next };
  }
  return null;
}

export function setExactHp(c, exactHp, reason = '') {
  if (!c) return;
  const diff = Math.max(0, Math.min(c.maxHp, exactHp)) - c.hp;
  if (diff !== 0) adjustHp(c, diff, reason, { ignoreResist: true });
}

export function grantTempHp(c, amount, reason = '') {
  if (!c) return;
  const incoming = Math.max(0, Math.floor(Number(amount) || 0));
  c.tempHp = applyTempHpRule(c.tempHp, incoming);
  addLog(c.name, `obtiene ${incoming} PG temporales`, `${reason ? `${reason} · ` : ''}PG temp actuales: ${c.tempHp} (no acumulables, p. 29)`, '🛡');
  emitToast(`${c.name}: ${c.tempHp} PG temporales`);
  saveState('all');
}

export function rollDeathSave(c, d20) {
  if (!c || c.hp > 0) return null;
  const res = resolveDeathSaveRoll(c.deathSaves, d20);
  c.deathSaves = { successes: res.successes, failures: res.failures, stable: res.stable };
  if (res.revived) { c.hp = 1; c.defeated = false; removeCond(c, 'Inconsciente'); }
  else if (res.dead) c.defeated = true;
  addLog(c.name, `Salvación de muerte (d20: ${d20})`, res.note, res.revived ? '✦' : res.dead ? '☠' : '⧗');
  emitToast(`${c.name}: ${res.note}`);
  saveState('all');
  return res;
}

export function setExhaustion(c, level) {
  if (!c) return;
  const next = Math.max(0, Math.min(6, Math.floor(Number(level) || 0)));
  c.exhaustion = next;
  const round = getState()?.round || 1;
  c.turnMovement = Math.min(c.turnMovement ?? getEffectiveSpeed(c, round), getEffectiveSpeed(c, round));
  if (next >= 6) {
    c.hp = 0;
    c.defeated = true;
  }
  const pen = next > 0 ? `(-${next * 2} a pruebas d20, -${next * 1.5} m vel.)` : 'Sin cansancio';
  addLog(c.name, `Cansancio nivel ${next}`, next >= 6 ? 'Nivel 6: muerte (p. 363)' : pen, '😮‍💨');
  emitToast(`${c.name}: Cansancio ${next} ${pen}`);
  saveState('all');
}

export function toggleHeroicInspiration(c) {
  if (!c) return;
  c.heroicInspiration = !c.heroicInspiration;
  addLog(c.name, c.heroicInspiration ? 'recibe Inspiración Heroica' : 'usa Inspiración Heroica', 'Permite repetir cualquier dado (p. 13)', '★');
  emitToast(`${c.name}: Inspiración Heroica ${c.heroicInspiration ? 'activa' : 'gastada'}`);
  saveState('all');
}

export function toggleCondition(c, conditionName) {
  if (!c || !conditionName) return;
  if (!Array.isArray(c.conditions)) c.conditions = [];
  const exists = c.conditions.includes(conditionName);
  if (exists) {
    c.conditions = c.conditions.filter(x => x !== conditionName);
    addLog(c.name, `quita estado: ${conditionName}`, '', '◌');
  } else {
    c.conditions.push(conditionName);
    let note = getConditionMeta(conditionName)?.short || '';
    if (isIncapacitated(c) && c.concentration) {
      note = `Pierde concentración (${c.concentration.spell}) · ${note}`;
      c.concentration = null;
      c.markedTargetId = null;
    }
    addLog(c.name, `gana estado: ${conditionName}`, note, '⚠');
  }
  saveState('all');
}

export function reviveCombatant(c, minHp = 1) {
  if (!c) return false;
  c.hp = Math.max(1, Math.min(c.maxHp || 1, Math.floor(Number(minHp) || 1)));
  c.defeated = false;
  c.deathSaves = { successes: 0, failures: 0, stable: false };
  if ((Number(c.exhaustion) || 0) >= 6) c.exhaustion = 5;
  removeCond(c, 'Inconsciente');
  removeCond(c, 'Derribado');
  addLog(c.name, 'vuelve a la vida', `${c.hp}/${c.maxHp} PG`, '✨');
  saveState('all');
  emitToast(`✨ ${c.name} revivido con ${c.hp} PG`);
  return true;
}
