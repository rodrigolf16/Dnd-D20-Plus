import { STANDARD_ACTIONS, UNARMED_MODES } from '../../data/rules/actions.js';
import { signed } from '../../domain/shared/formatters.js';
import {
  hasFeature,
  hasHealingPotion,
  hasHuntersMark,
  hasLargeForm,
  hasLightWeapons,
  hasMellarAccess
} from '../../domain/combat/combatant-features.js';
import { getUniversalClassActions } from '../../domain/combat/class-capabilities.js';
import { canUseNickAttack, canUseOffhandAttack, formatWeaponRangeLabel } from '../../domain/combat/attack-rules.js';
import { canCastInCurrentForm, canSpendSpellSlotThisTurn, getSpellMeta, spellActionType } from '../../domain/combat/spell-rules.js';
import { emitToast, notify, postVttMessage, saveState, uiState } from '../../application/store/encounter-store.js';
import { addLog } from '../../application/use-cases/combat-log.js';
import {
  activateSteadyAim,
  resolveStandardAction,
  toggleLargeForm,
  toggleRage,
  toggleWildShape,
  useCounter
} from '../../application/use-cases/class-actions.js';
import { executeUniversalClassAction } from '../../application/use-cases/universal-class-actions.js';
import { openActionModal } from '../controllers/action-modal-controller.js';
import { rollDice3D } from '../dice3d/dice-tray-overlay.js';

export function makeBg3Tile({ icon = '✦', label, meta = '', mastery = '', selected = false, disabled = false, title = '', onClick }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `bg3-tile${selected ? ' selected' : ''}${disabled ? ' disabled' : ''}`;
  if (title) btn.title = title;
  btn.innerHTML = '<div class="bg3-tile-top"><span></span></div><div class="bg3-tile-sub"></div>';
  btn.querySelector('.bg3-tile-top span').textContent = `${icon} ${label}`;
  btn.querySelector('.bg3-tile-sub').textContent = meta;
  if (mastery) {
    const m = document.createElement('span');
    m.className = 'bg3-tile-mastery';
    m.textContent = `★ ${mastery}`;
    btn.append(m);
  }
  btn.addEventListener('click', onClick);
  return btn;
}

export function renderHudActionChips({ chips, c, state, ts, actionAvail, clearTargeting }) {
  const mc = uiState.mapCombat;
  if (mc.tab === 'weapons') {
    const atkWeapons = (c.weapons || []).map((w, idx) => ({ w, idx })).filter(({ w }) => w.attack != null);
    const hasExplicitEq = atkWeapons.some(({ w }) => w.equipped === true);
    const equippedList = hasExplicitEq ? atkWeapons.filter(({ w }) => w.equipped === true) : atkWeapons;
    const stowedList = hasExplicitEq ? atkWeapons.filter(({ w }) => w.equipped !== true) : [];

    equippedList.forEach(({ w, idx }) => {
      const sel = mc.weaponIdx === idx && mc.attackMode === 'normal';
      chips.append(makeBg3Tile({
        icon: w.range ? '🏹' : '⚔',
        label: `${w.name} ${signed(w.attack)}`,
        meta: `${w.damage} · ${formatWeaponRangeLabel(w)}`,
        mastery: w.mastery || '',
        selected: sel,
        disabled: !actionAvail,
        title: 'Arma en mano · Clic para marcar alcance y elegir objetivo en el mapa',
        onClick: () => {
          if (sel) clearTargeting();
          else { clearTargeting(); mc.weaponIdx = idx; mc.attackMode = 'normal'; mc.targetId = mc.targetId || state.currentTargetId; }
          notify('map');
        }
      }));
    });
    if (stowedList.length) {
      const det = document.createElement('details');
      det.className = 'left-stowed-details';
      const sum = document.createElement('summary');
      sum.textContent = `Otras armas (${stowedList.length} sin equipar)`;
      det.append(sum);
      stowedList.forEach(({ w }) => {
        det.append(makeBg3Tile({
          icon: '🔄',
          label: `Equipar: ${w.name}`,
          meta: ts.bonus ? 'Gasta Acción Adicional' : 'Sin Adicional disponible',
          disabled: !ts.bonus,
          title: 'Cambiar a esta arma en mano consumiendo tu Acción Adicional',
          onClick: () => {
            if (!ts.bonus) { emitToast('Ya gastaste la Acción Adicional este turno'); return; }
            w.equipped = true;
            c.turnState.bonus = false;
            addLog(c.name, `equipó ${w.name} en mano`, 'Acción Adicional gastada', '✋');
            saveState('all');
            emitToast(`✋ ${c.name} equipó ${w.name} (Acción Adicional)`);
          }
        }));
      });
      chips.append(det);
    }
    if (hasMellarAccess(c)) {
      const nickCheck = canUseNickAttack(c);
      const nickIdx = (c.weapons || []).findIndex(w => /mellar/i.test(w.mastery || ''));
      chips.append(makeBg3Tile({
        icon: '⚡', label: 'Mellar (Nick)', meta: nickCheck.allowed ? 'Extra sin Adicional' : 'Bloqueado',
        selected: mc.attackMode === 'nick' && mc.weaponIdx !== null, disabled: !nickCheck.allowed, title: nickCheck.reason,
        onClick: () => {
          if (!nickCheck.allowed) { emitToast(nickCheck.reason); return; }
          clearTargeting(); mc.weaponIdx = nickIdx >= 0 ? nickIdx : 0; mc.attackMode = 'nick'; mc.targetId = mc.targetId || state.currentTargetId; notify('map');
        }
      }));
    }
    if (hasLightWeapons(c)) {
      const offCheck = canUseOffhandAttack(c);
      const lightIdx = (c.weapons || []).findIndex(w => (w.tags || []).some(t => /ligera/i.test(t)));
      chips.append(makeBg3Tile({
        icon: '🗡', label: 'Mano secundaria', meta: offCheck.allowed ? (offCheck.keepMod ? 'Adic. (+mod)' : 'Adic. (sin mod.)') : 'Bloqueado',
        selected: mc.attackMode === 'offhand' && mc.weaponIdx !== null, disabled: !offCheck.allowed, title: offCheck.reason,
        onClick: () => {
          if (!offCheck.allowed) { emitToast(offCheck.reason); return; }
          clearTargeting(); mc.weaponIdx = lightIdx >= 0 ? lightIdx : 0; mc.attackMode = 'offhand'; mc.targetId = mc.targetId || state.currentTargetId; notify('map');
        }
      }));
    }
    return;
  }

  if (mc.tab === 'spells') {
    (c.spells?.names || []).forEach(name => {
      const meta = getSpellMeta(name);
      const actType = spellActionType(name, c);
      const isCantrip = meta.level === 0;
      const formOk = canCastInCurrentForm(c, name);
      const slotOk = canSpendSpellSlotThisTurn(c, { isCantrip, isFreeCast: false });
      const resSpent = ['action', 'bonus', 'reaction'].includes(actType) && !ts[actType];
      const sel = mc.spellName === name;
      chips.append(makeBg3Tile({
        icon: '✧', label: `${name}${meta.concentration ? ' ◎' : ''}`,
        meta: `${isCantrip ? 'Truco' : `Nv.${meta.level}`} · ${meta.range ? `${meta.range} m` : 'Lanzador'}`,
        selected: sel, disabled: !formOk.allowed || resSpent || (!isCantrip && !slotOk.allowed),
        title: !formOk.allowed ? formOk.reason : !slotOk.allowed ? slotOk.reason : meta.desc,
        onClick: () => {
          if (!formOk.allowed) { emitToast(formOk.reason); return; }
          if (sel) clearTargeting();
          else { clearTargeting(); mc.spellName = name; mc.spellCastLevel = meta.level; mc.targetId = mc.targetId || state.currentTargetId; }
          notify('map');
        }
      }));
    });
    return;
  }

  if (mc.tab === 'bonus') {
    if (hasFeature(c, /^furia$/i)) chips.append(makeBg3Tile({ icon: '🔥', label: c.raging ? 'Terminar Furia' : 'Entrar en Furia', meta: c.raging ? 'Activa' : 'Adicional · Bárbaro', selected: c.raging, disabled: !c.raging && !ts.bonus, onClick: () => toggleRage(c) }));
    if (hasLargeForm(c)) chips.append(makeBg3Tile({ icon: '⬆', label: c.largeFormActive ? 'Fin Forma grande' : 'Forma grande (2×2)', meta: '+3 m vel. · Adic.', selected: c.largeFormActive, disabled: !c.largeFormActive && !ts.bonus, onClick: () => toggleLargeForm(c) }));
    if (hasFeature(c, /^forma salvaje$/i)) chips.append(makeBg3Tile({ icon: '🐺', label: c.wildShaped ? 'Salir Forma salvaje' : 'Forma salvaje', meta: '+15 PG temp · CA 17', selected: c.wildShaped, disabled: !c.wildShaped && !ts.bonus, onClick: () => toggleWildShape(c) }));
    if (hasHuntersMark(c)) chips.append(makeBg3Tile({ icon: '◎', label: 'Marca del cazador', meta: '27 m · +1d6 fuerza', disabled: !ts.bonus, onClick: () => openActionModal({ name: 'Marca del cazador', kind: 'spell', isMark: true }) }));
    if (hasFeature(c, /acción astuta/i)) chips.append(makeBg3Tile({ icon: '⚡', label: 'Acción astuta', meta: 'Correr/Destrabar/Esconder', disabled: !ts.bonus, onClick: () => openActionModal({ name: 'Acción astuta', kind: 'bonus', cunningAction: true }) }));
    if (hasFeature(c, /puntería certera/i)) chips.append(makeBg3Tile({ icon: '🎯', label: 'Puntería certera', meta: c.turnMoved ? 'Ya se movió' : 'Ventaja · 0 m', disabled: !ts.bonus || c.turnMoved, onClick: () => activateSteadyAim(c) }));
    if (hasHealingPotion(c)) chips.append(makeBg3Tile({ icon: '✚', label: 'Poción de curación', meta: '2d4+2 · Adicional', disabled: !ts.bonus, onClick: () => openActionModal({ name: 'Poción de curación', kind: 'bonus', isPotion: true }) }));
    getUniversalClassActions(c).forEach(act => {
      const cnt = act.counterKey ? useCounter(act.counterKey, c) : null;
      const costSpent = (act.cost === 'bonus' && !ts.bonus) || (act.cost === 'action' && !ts.action) || (act.cost === 'reaction' && !ts.reaction);
      chips.append(makeBg3Tile({
        icon: act.icon, label: act.name,
        meta: `${act.cost === 'free' ? 'Sin acción' : act.cost === 'bonus' ? 'Adicional' : act.cost === 'reaction' ? 'Reacción' : 'Acción'}${cnt ? ` · ${cnt.remaining}/${cnt.max}` : ''}`,
        disabled: costSpent || (cnt && cnt.remaining <= 0), title: act.short,
        onClick: async () => {
          if (act.id === 'cls-second-wind') {
            const res = await rollDice3D({ dice: [{ sides: 10, count: 1 }], modifier: Number(c.level) || 1, label: `${c.name} · Tomar aliento`, theme: 'emerald', onBroadcast: spec => postVttMessage({ type: 'DICE_3D_ROLL', spec }) });
            executeUniversalClassAction(c, act, { amount: res.total });
          } else {
            executeUniversalClassAction(c, act);
          }
        }
      }));
    });
    return;
  }

  if (mc.tab === 'standard') {
    STANDARD_ACTIONS.forEach(act => {
      chips.append(makeBg3Tile({ icon: act.icon, label: act.name, meta: act.meta, disabled: !ts.action, title: act.short, onClick: () => resolveStandardAction(act, openActionModal) }));
    });
    return;
  }

  if (mc.tab === 'unarmed') {
    UNARMED_MODES.forEach(u => {
      const sel = mc.unarmedMode === u.id;
      chips.append(makeBg3Tile({
        icon: '👊', label: u.name, meta: 'Alcance 1,5 m', selected: sel, disabled: !actionAvail, title: u.short,
        onClick: () => {
          if (sel) clearTargeting();
          else { clearTargeting(); mc.unarmedMode = u.id; mc.targetId = mc.targetId || state.currentTargetId; }
          notify('map');
        }
      }));
    });
  }
}
