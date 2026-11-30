import { getRageDamageBonus } from '../../domain/combat/combatant-features.js';
import { collectRealLightSources, isUmbralInvisible } from '../../domain/map/enemy-vision-rules.js';
import { byId, getState, saveState } from '../../application/store/encounter-store.js';
import { addLog } from '../../application/use-cases/combat-log.js';
import { $ } from '../shared/dom.js';

export function renderConditionBadges(c) {
  const root = $('#conditionBadges');
  root.replaceChildren();
  const addPill = (text, cls = '', onRemove = null) => {
    const pill = document.createElement('span');
    pill.className = `condition-pill ${cls}`.trim();
    const label = document.createElement('span');
    label.textContent = text;
    pill.append(label);
    if (onRemove) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = '×';
      btn.title = `Quitar ${text}`;
      btn.setAttribute('aria-label', `Quitar ${text}`);
      btn.addEventListener('click', onRemove);
      pill.append(btn);
    }
    root.append(pill);
  };

  if (c.concentration) {
    const target = c.concentration.targetId ? byId(c.concentration.targetId) : null;
    addPill(`◎ Concentración: ${c.concentration.spell}${target ? ` (${target.name})` : ''}`, 'conc', () => {
      const spellName = c.concentration.spell;
      c.concentration = null;
      if (/marca del cazador/i.test(spellName)) c.markedTargetId = null;
      addLog(c.name, `pierde/suelta concentración en ${spellName}`, 'Concentración finalizada', '◌');
      saveState('all');
    });
  }
  if (c.raging) {
    addPill(`🔥 Furia activa (+${getRageDamageBonus(c)} daño, resistencia física)`, 'warn', () => {
      c.raging = false;
      addLog(c.name, 'termina su Furia', 'Bonificador desactivado', '◌');
      saveState('all');
    });
  }
  if (c.tempHp > 0) addPill(`🛡 +${c.tempHp} PG temporales`, 'conc');
  if (c.exhaustion > 0) addPill(`😮‍💨 Cansancio Nv.${c.exhaustion} (-${c.exhaustion * 2} d20)`, 'warn');
  if (c.heroicInspiration) addPill('★ Inspiración Heroica', 'conc');
  if (c.largeFormActive) addPill('⬆ Forma grande (2×2)', 'conc');
  if (c.wildShaped) addPill('🐺 Forma salvaje (Luna)', 'conc');
  if (c.vexTargetId) addPill('★ Molestar activo (Ventaja)', 'conc');
  if (c.recklessUntilTurn) addPill('⚠ Ataque temerario (ventaja contra él hasta su turno)', 'warn');
  if (c.steadyAimActive) addPill('◎ Puntería certera (ventaja próximo ataque)', '');
  const state = getState();
  if (state.map && isUmbralInvisible(c, state.map.tokens?.[c.id], state, collectRealLightSources(state))) {
    addPill('👻 Invisible (oscuridad total · Visión en la umbra)', 'umbral');
  }
  if (c.defeated) addPill('✕ Fuera de combate', 'warn');

  (c.conditions || []).forEach(cond => {
    addPill(cond, '', () => {
      c.conditions = c.conditions.filter(x => x !== cond);
      saveState('all');
    });
  });
}
