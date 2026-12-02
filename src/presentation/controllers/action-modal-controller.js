import { limitedUseKeyFor } from '../../domain/combat/combatant-features.js';
import { spellActionType } from '../../domain/combat/spell-rules.js';
import { copyToClipboard } from '../../infrastructure/browser/clipboard.js';
import { broadcastStateNow, byId, emitToast, getState, uiState, viewed } from '../../application/store/encounter-store.js';
import { resolveAttackAction } from '../../application/use-cases/attack-resolver.js';
import {
  resolveCunningAction,
  resolveGenericAction,
  resolveHealingPotionAction,
  resolveHideAction,
  resolveHuntersMarkAction,
  resolveSpellAction
} from '../../application/use-cases/action-resolver.js';
import { cancelHuntersMark, useCounter } from '../../application/use-cases/class-actions.js';
import { $, $$, closeDialog, openDialog } from '../shared/dom.js';
import {
  readAttackFlags,
  selectedWeapon,
  setRollMode,
  updateAttackVerdict,
  updatePhysicalActionCards
} from './action-modal-view.js';
import { configureAttackDialog, configureSpecialActionDialog } from './action-modal-configurator.js';
import { clearPendingMobileAction } from './mobile-action-handler.js';

function validateActionAvailable(c, cfg) {
  const { name, kind, attackMode, isMark } = cfg;
  if (kind === 'attack') {
    if (attackMode === 'opportunity' && !c.turnState.reaction) return 'Ya gastó su Reacción';
    if (attackMode === 'offhand' && !c.turnState.bonus) return 'Ya gastó su Acción adicional';
    if (attackMode === 'nick') {
      if (c.turnNickUsed) return 'Mellar ya usado este turno (máx. 1/turno)';
      if (!c.turnBaseAttackMade) return 'Primero registra un ataque en Atacar para habilitar Mellar';
    }
    if (!attackMode || attackMode === 'normal') {
      if (!c.turnState.action && !(c.attackSequenceOpen && c.turnAttacksRemaining > 0)) return 'Ya gastó su Acción este turno';
      if (c.turnAttacksRemaining <= 0) return 'Ya resolvió todos los ataques de esta acción';
    }
    return null;
  }
  if (!isMark) {
    const resKey = kind === 'spell' ? spellActionType(name, c) : kind;
    if (['action', 'bonus', 'reaction'].includes(resKey) && !c.turnState[resKey]) {
      return `${resKey === 'bonus' ? 'Acción adicional' : resKey === 'reaction' ? 'Reacción' : 'Acción'} ya gastada este turno`;
    }
    const limKey = limitedUseKeyFor(name);
    const limCounter = limKey ? useCounter(limKey, c) : null;
    if (limCounter && limCounter.remaining <= 0) return `${name}: no quedan usos`;
  }
  return null;
}

export function openActionModal(actionCfg) {
  const c = viewed();
  const blockMsg = validateActionAvailable(c, actionCfg);
  if (blockMsg) { emitToast(blockMsg); return; }

  const isAttack = actionCfg.kind === 'attack';
  uiState.currentAction = { ...actionCfg };

  $('#dialogTitle').textContent = actionCfg.name;
  $('#resolveAction').disabled = false;
  $('#cancelMarkBtn').hidden = true;
  $('#spellSlotField').hidden = true;
  $('#rollModeField').hidden = !isAttack;
  $('#weaponField').hidden = !isAttack;
  $('#targetField').hidden = !isAttack && !actionCfg.isMark && actionCfg.kind !== 'spell' && !actionCfg.isPotion;
  $('#physicalActionCards').hidden = true;
  $('#physicalAttackCard').hidden = true;
  $('#physicalDamageCard').hidden = true;
  $('#physicalAtkInput').value = '';
  $('#physicalDmgInput').value = '';
  $('#attackVerdictBadge').textContent = 'Sin anotar';
  $('#attackVerdictBadge').className = 'hit-verdict';
  ['#recklessToggle', '#rageDamageToggle', '#frenzyToggle', '#dreadToggle', '#sneakToggle', '#critToggle'].forEach(sel => { $(sel).hidden = true; });
  $('#critDamageCheck').checked = false;

  if (isAttack) configureAttackDialog(c, actionCfg.attackMode, actionCfg.weaponName || '');
  else configureSpecialActionDialog(c, actionCfg);

  const syncModalPreview = () => {
    const tgt = byId($('#targetSelect')?.value);
    if (!tgt || tgt.id === c.id) return;
    const w = isAttack ? selectedWeapon() : null;
    getState().livePreview = {
      actorId: c.id,
      actorName: c.name,
      targetId: tgt.id,
      targetName: tgt.name,
      weaponName: w?.name || '',
      spellName: actionCfg.kind === 'spell' ? actionCfg.name : '',
      title: w?.name || actionCfg.name || 'Ataque',
      tone: tgt.type === c.type ? 'ally' : 'enemy',
      kind: isAttack ? 'attack' : actionCfg.kind,
      source: 'dm'
    };
    broadcastStateNow();
  };
  if (isAttack || actionCfg.kind === 'spell') syncModalPreview();

  const focusSelector = !$('#physicalAttackCard').hidden
    ? '#physicalAtkInput'
    : (!$('#physicalDamageCard').hidden ? '#physicalDmgInput' : '#resolveAction');
  openDialog($('#actionDialog'), { mode: 'drawer', focusSelector });
}

export function wireActionModalEvents() {
  $$('#rollModeGroup button').forEach(btn => btn.addEventListener('click', () => setRollMode(btn.dataset.rollMode)));
  $('#weaponSelect').addEventListener('change', () => updatePhysicalActionCards());
  $('#targetSelect').addEventListener('change', () => {
    const v = $('#targetSelect').value;
    const c = viewed();
    const tgt = byId(v);
    if (v && v !== c.id) getState().currentTargetId = v;
    if (tgt && tgt.id !== c.id && uiState.currentAction) {
      const act = uiState.currentAction;
      const w = act.kind === 'attack' ? selectedWeapon() : null;
      getState().livePreview = {
        actorId: c.id, actorName: c.name, targetId: tgt.id, targetName: tgt.name,
        weaponName: w?.name || '', spellName: act.kind === 'spell' ? act.name : '',
        title: w?.name || act.name || 'Ataque', tone: tgt.type === c.type ? 'ally' : 'enemy',
        kind: act.kind, source: 'dm'
      };
      broadcastStateNow();
    }
    updatePhysicalActionCards();
  });
  $('#actionDialog')?.addEventListener('close', () => {
    const st = getState();
    if (st?.livePreview?.source === 'dm') {
      st.livePreview = null;
      broadcastStateNow();
    }
  });
  $('#spellSlotSelect').addEventListener('change', () => updatePhysicalActionCards());
  $('#recklessAttack').addEventListener('change', e => {
    setRollMode(e.target.checked ? 'advantage' : 'normal');
    if (viewed().raging && !viewed().turnFrenzyUsed) $('#frenzyCheck').checked = e.target.checked;
    updatePhysicalActionCards();
  });
  ['#rageDamageCheck', '#frenzyCheck', '#dreadDamage', '#sneakDamage', '#critDamageCheck'].forEach(sel => $(sel).addEventListener('change', () => updatePhysicalActionCards()));
  $('#physicalAtkInput').addEventListener('input', updateAttackVerdict);
  $('#copyAttackFormulaBtn').addEventListener('click', () => copyToClipboard($('#n20AttackFormula').textContent).then(ok => ok && emitToast(`Copiado: ${$('#n20AttackFormula').textContent}`)));
  $('#copyDamageFormulaBtn').addEventListener('click', () => copyToClipboard($('#n20DamageFormula').textContent).then(ok => ok && emitToast(`Copiado: ${$('#n20DamageFormula').textContent}`)));
  $('#cancelMarkBtn').addEventListener('click', () => { cancelHuntersMark(); closeDialog($('#actionDialog')); });
  $('#resolveAction').addEventListener('click', () => {
    const act = uiState.currentAction;
    if (!act) return;
    const c = viewed();
    const target = byId($('#targetSelect').value);
    if (target && target.id !== c.id) getState().currentTargetId = target.id;
    let ok = false;
    if (act.kind === 'attack') ok = resolveAttackAction({ c, actionName: act.name, attackMode: act.attackMode, weapon: selectedWeapon(), target, flags: readAttackFlags(), d20Raw: $('#physicalAtkInput').value.trim(), dmgRaw: $('#physicalDmgInput').value.trim(), atkFormulaLabel: $('#n20AttackFormula').textContent });
    else if (act.isMark) ok = resolveHuntersMarkAction({ c, target, slotKey: $('#spellSlotSelect').value });
    else if (act.isPotion) ok = resolveHealingPotionAction({ c, target, healRaw: $('#physicalDmgInput').value.trim() });
    else if (act.isHide) ok = resolveHideAction({ c, d20Raw: $('#physicalAtkInput').value.trim() });
    else if (act.cunningAction) ok = resolveCunningAction({ c, choice: $('#spellSlotSelect').value, d20Raw: $('#physicalAtkInput').value.trim() });
    else if (act.kind === 'spell') ok = resolveSpellAction({ c, name: act.name, target, slotKey: $('#spellSlotSelect').value, d20Raw: $('#physicalAtkInput').value.trim(), valRaw: $('#physicalDmgInput').value.trim() });
    else ok = resolveGenericAction({ c, name: act.name, kind: act.kind, customDice: act.customDice, resRaw: $('#physicalDmgInput').value.trim() });
    if (ok) {
      clearPendingMobileAction();
      closeDialog($('#actionDialog'));
    }
  });
}
