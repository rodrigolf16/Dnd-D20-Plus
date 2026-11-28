import { getEffectiveAc } from '../../domain/combat/condition-rules.js';
import { byId, emitToast, getState, postVttMessage, saveState } from '../../application/store/encounter-store.js';
import { adjustHp } from '../../application/use-cases/hp-actions.js';
import { addLog } from '../../application/use-cases/combat-log.js';
import { rollDice3D } from '../dice3d/dice-tray-overlay.js';

export function handleMobileDiceRoll(spec, clientInfo) {
  if (!spec || !Array.isArray(spec.dice)) return;
  const state = getState();
  const actor = byId(spec.characterId || clientInfo?.characterId);
  const target = byId(spec.targetId || state.livePreview?.targetId || state.currentTargetId);
  const isAttack = spec.rollKind === 'attack';
  const isDamage = spec.rollKind === 'damage';
  const isHeal = spec.rollKind === 'heal';
  const targetAc = isAttack && target ? getEffectiveAc(target) : null;

  rollDice3D({
    dice: spec.dice,
    modifier: Number(spec.modifier) || 0,
    label: spec.label || `${actor?.name || 'Jugador'} · Tirada móvil`,
    rollMode: spec.rollMode || 'normal',
    theme: spec.theme || (isDamage ? 'emerald' : 'gold'),
    targetAc,
    targetName: target?.name || spec.targetName || '',
    revealAc: true,
    onBroadcast: bSpec => postVttMessage({ type: 'DICE_3D_ROLL', spec: bSpec })
  }).then(res => {
    if (isDamage && target && res.total > 0) {
      addLog(actor?.name || 'Jugador', `tira daño 3D desde el celular → ${target.name}`, `${spec.label || 'Ataque'} · ${res.total} daño`, '💥');
      adjustHp(target, -res.total, `${spec.weaponName || 'Ataque'} (${actor?.name || 'Jugador'})`, {
        damageType: spec.damageType || '',
        isCrit: Boolean(spec.isCrit),
        killerName: actor?.name || 'Jugador'
      });
    } else if (isHeal && actor && res.total > 0) {
      adjustHp(actor, res.total, `${spec.label || 'Curación móvil'} (${actor.name})`);
    } else if (isAttack) {
      const verdict = res.hitOutcome === 'crit' ? '¡CRÍTICO!' : res.hitOutcome === 'hit' ? '¡IMPACTO!' : 'FALLO';
      addLog(actor?.name || 'Jugador', `tira ataque 3D desde el celular`, `${spec.label || ''} · Total ${res.total}${target ? ` vs ${target.name} (${verdict})` : ''}`, '🎲');
      saveState('log');
    }
  });
}

export function handleMobileInventoryUpdate(inv, clientInfo) {
  if (!inv || typeof inv !== 'object') return;
  const c = byId(inv.characterId || clientInfo?.characterId);
  if (!c) return;
  if (Array.isArray(inv.equippedWeapons) && Array.isArray(c.weapons)) {
    const eqSet = new Set(inv.equippedWeapons.map(x => String(x).toLowerCase()));
    c.weapons.forEach(w => { w.equipped = eqSet.has(String(w.name).toLowerCase()); });
  }
  if (inv.coins) c.coins = { ...inv.coins };
  if (Array.isArray(inv.items)) c.inventoryItems = inv.items;
  if (inv.spentBonusAction && c.turnState) {
    c.turnState.bonus = false;
    addLog(c.name, `cambió arma en mano (${inv.swappedWeapon || 'equipo'})`, 'Gastó Acción Adicional', '✋');
    emitToast(`✋ ${c.name} cambió de arma (Acción Adicional gastada)`);
  } else {
    emitToast(`🎒 ${c.name} actualizó su equipo`);
  }
  saveState('all');
}
