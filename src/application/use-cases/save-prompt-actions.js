import { signed } from '../../domain/shared/formatters.js';
import { getAbilityMod } from '../../domain/combat/combatant-stats.js';
import { byId, emitToast, getState, saveState } from '../store/encounter-store.js';
import { addLog } from './combat-log.js';

export const SAVE_ABILITIES = [
  { key: 'Fue', short: 'FUE', label: 'Fuerza' },
  { key: 'Des', short: 'DES', label: 'Destreza' },
  { key: 'Con', short: 'CON', label: 'Constitución' },
  { key: 'Int', short: 'INT', label: 'Inteligencia' },
  { key: 'Sab', short: 'SAB', label: 'Sabiduría' },
  { key: 'Car', short: 'CAR', label: 'Carisma' }
];

export function normalizeSaveAbility(raw) {
  const txt = String(raw || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/^fue|fuerza|str/.test(txt)) return SAVE_ABILITIES[0];
  if (/^des|destreza|dex/.test(txt)) return SAVE_ABILITIES[1];
  if (/^con|constitucion/.test(txt)) return SAVE_ABILITIES[2];
  if (/^int|inteligencia/.test(txt)) return SAVE_ABILITIES[3];
  if (/^sab|sabiduria|wis/.test(txt)) return SAVE_ABILITIES[4];
  if (/^car|carisma|cha/.test(txt)) return SAVE_ABILITIES[5];
  return SAVE_ABILITIES[1];
}

export function getCombatantSaveBonus(c, abilityKey) {
  if (!c) return 0;
  const spec = normalizeSaveAbility(abilityKey);
  if (c.saves && c.saves[spec.key] != null && Number.isFinite(Number(c.saves[spec.key]))) {
    return Number(c.saves[spec.key]);
  }
  return getAbilityMod(c, spec.key);
}

export function requestSavingThrow({ target, ability = 'Des', dc = 13, sourceName = '', effectNote = '' }) {
  const state = getState();
  const c = typeof target === 'string' ? byId(target) : target;
  if (!state || !c) return null;

  const spec = normalizeSaveAbility(ability);
  const parsedDc = Math.max(1, Math.min(35, Math.round(Number(dc) || 13)));
  const bonus = getCombatantSaveBonus(c, spec.key);

  state.activeSavePrompt = {
    id: `save-${Date.now()}`,
    targetId: c.id,
    targetName: c.name,
    targetType: c.type === 'enemy' ? 'enemy' : 'pc',
    ability: spec.key,
    abilityShort: spec.short,
    abilityLabel: spec.label,
    dc: parsedDc,
    saveBonus: bonus,
    sourceName: String(sourceName || '').trim(),
    effectNote: String(effectNote || '').trim(),
    createdAt: Date.now()
  };

  addLog(
    c.name,
    `debe realizar Tirada de Salvación de ${spec.label} (CD ${parsedDc})`,
    `${sourceName ? `${sourceName} · ` : ''}Bono ${signed(bonus)}`,
    '🛡'
  );
  saveState('all');
  emitToast(`🛡 Salvación de ${spec.short} (CD ${parsedDc}) pedida a ${c.name}`);
  return state.activeSavePrompt;
}

export function resolveSavingThrow({ outcome = 'pass', rollTotal = null } = {}) {
  const state = getState();
  const sp = state?.activeSavePrompt;
  if (!sp) return;
  const passed = outcome === 'pass';
  const totalTxt = rollTotal != null ? `Total ${rollTotal} vs CD ${sp.dc} · ` : `CD ${sp.dc} · `;
  addLog(
    sp.targetName,
    `Salvación de ${sp.abilityLabel}: ${passed ? 'ÉXITO' : 'FALLO'}`,
    `${totalTxt}${sp.sourceName || 'Tirada de salvación'}`,
    passed ? '✓' : '✕'
  );
  state.activeSavePrompt = null;
  saveState('all');
  emitToast(`${passed ? '✓' : '✕'} ${sp.targetName} ${passed ? 'superó' : 'falló'} la salvación de ${sp.abilityShort}${rollTotal != null ? ` (${rollTotal} vs CD ${sp.dc})` : ''}`);
}

export function dismissSavingThrow() {
  const state = getState();
  if (!state?.activeSavePrompt) return;
  state.activeSavePrompt = null;
  saveState('all');
}
