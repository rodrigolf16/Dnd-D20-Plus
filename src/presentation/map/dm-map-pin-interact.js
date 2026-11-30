import { formatMeters, signed } from '../../domain/shared/formatters.js';
import { getUniversalClassActions } from '../../domain/combat/class-capabilities.js';
import { hasFeature, hasHealingPotion, hasHuntersMark } from '../../domain/combat/combatant-features.js';
import { getEffectiveAc } from '../../domain/combat/condition-rules.js';
import { canCastInCurrentForm, getSpellMeta } from '../../domain/combat/spell-rules.js';
import { computeGridDistanceMeters, evaluateSpellTactics, evaluateWeaponAttackTactics } from '../../domain/map/distance-tactics.js';
import { getState, notify, uiState } from '../../application/store/encounter-store.js';
import { useCounter } from '../../application/use-cases/class-actions.js';
import {
  applyBardicInspirationInteraction,
  applyHelpInteraction,
  applyQuickBuffSpell,
  isOffensiveSpell,
  isSupportSpell
} from '../../application/use-cases/pin-interactions.js';
import { inspectCombatant } from '../../application/use-cases/turn-flow.js';
import { executeUniversalClassAction } from '../../application/use-cases/universal-class-actions.js';
import { openActionModal } from '../controllers/action-modal-controller.js';
import { clearMapTargeting } from './dm-map-combat-bar.js';
import { showMapMenuAt } from './dm-map-context-menu.js';

function addSection(root, text) {
  const el = document.createElement('div');
  el.className = 'map-ctx-section';
  el.textContent = text;
  root.append(el);
}

function addNote(root, text) {
  const el = document.createElement('div');
  el.className = 'map-ctx-note';
  el.textContent = text;
  root.append(el);
}

function addAction(root, close, { icon, label, sub = '', onClick }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'map-ctx-item';
  btn.setAttribute('role', 'menuitem');
  btn.innerHTML = '<span class="map-ctx-ico" aria-hidden="true"></span><span class="map-ctx-lbl"></span>';
  btn.querySelector('.map-ctx-ico').textContent = icon;
  btn.querySelector('.map-ctx-lbl').textContent = label;
  if (sub) {
    const s = document.createElement('small');
    s.className = 'map-ctx-sub';
    s.textContent = sub;
    btn.append(s);
  }
  btn.addEventListener('click', () => { close(); onClick(); });
  root.append(btn);
}

function triggerWeaponAttack(actor, target, weaponIdx) {
  const state = getState();
  state.currentTargetId = target.id;
  if (state.activeTurnId === actor.id) {
    clearMapTargeting();
    Object.assign(uiState.mapCombat, { weaponIdx, attackMode: 'normal', targetId: target.id });
    notify('map');
    return;
  }
  const w = (actor.weapons || [])[weaponIdx];
  inspectCombatant(actor.id);
  openActionModal({ name: w ? `Atacar (${w.name})` : 'Atacar', kind: 'attack', attackMode: 'normal', weaponName: w?.name || '' });
}

function triggerSpellOnTarget(actor, target, spellName) {
  const meta = getSpellMeta(spellName);
  if (meta.level === 0 && isSupportSpell(spellName) && !meta.heal) {
    applyQuickBuffSpell(actor, target, spellName);
    return;
  }
  const state = getState();
  state.currentTargetId = target.id;
  if (state.activeTurnId === actor.id) {
    clearMapTargeting();
    Object.assign(uiState.mapCombat, { spellName, spellCastLevel: meta.level, targetId: target.id });
    notify('map');
    return;
  }
  inspectCombatant(actor.id);
  openActionModal({ name: spellName, kind: 'spell', isMark: /^marca del cazador$/i.test(spellName) });
}

function getInRangeWeapons(actor, target, state) {
  const all = (actor.weapons || [])
    .map((w, idx) => ({ w, idx, tac: evaluateWeaponAttackTactics({ attacker: actor, weapon: w, target, state }) }))
    .filter(({ w, tac }) => w.attack != null && tac.inRange);
  const eq = all.filter(({ w }) => w.equipped === true);
  return eq.length ? eq : all;
}

function getInRangeSpells(actor, target, state, isAlly) {
  return (actor.spells?.names || [])
    .filter(name => (isAlly ? isSupportSpell(name) : isOffensiveSpell(name)))
    .filter(name => canCastInCurrentForm(actor, name).allowed)
    .map(name => ({ name, meta: getSpellMeta(name), tac: evaluateSpellTactics({ caster: actor, spellName: name, target, state }) }))
    .filter(({ tac }) => !tac.spec.isSelf && tac.inRange);
}

export function openPinInteractionMenu(actor, target, { clientX, clientY }) {
  const state = getState();
  const isAlly = actor.type === target.type;
  const dist = computeGridDistanceMeters(state.map.tokens?.[actor.id], actor, state.map.tokens?.[target.id], target, state.map);
  const inMelee = dist === null || dist <= 1.5;
  const weapons = getInRangeWeapons(actor, target, state);
  const spells = getInRangeSpells(actor, target, state, isAlly);
  const wallBlocked = weapons[0]?.tac.lineBlocked || spells[0]?.tac.lineBlocked;
  const subHead = `${dist != null ? `📏 ${formatMeters(dist)} m · ` : ''}${isAlly ? 'Aliado' : `Enemigo · CA ${getEffectiveAc(target)}`}${wallBlocked ? ' · 🧱 Pared' : ''}`;

  showMapMenuAt(clientX, clientY, (root, close) => {
    const hd = document.createElement('div');
    hd.className = 'map-ctx-head';
    hd.innerHTML = '<b></b><small></small>';
    hd.querySelector('b').textContent = `${actor.name} → ${target.name}`;
    hd.querySelector('small').textContent = subHead;
    root.append(hd);

    let count = 0;
    if (isAlly) {
      if (dist === null || dist <= 9) {
        count += 1;
        addAction(root, close, { icon: '🤝', label: 'Ayudar (dar Ventaja)', sub: 'Acción', onClick: () => applyHelpInteraction(actor, target) });
      }
      if (spells.length) {
        addSection(root, 'Conjuros de apoyo en alcance');
        spells.slice(0, 6).forEach(({ name, meta }) => {
          count += 1;
          const sub = /^gu[ií]a$/i.test(name) ? '+1d4 · Conc.' : meta.heal ? `Cura ${meta.heal}` : meta.level === 0 ? 'Truco' : `Nv.${meta.level}`;
          addAction(root, close, { icon: meta.heal ? '💚' : '✧', label: name, sub, onClick: () => triggerSpellOnTarget(actor, target, name) });
        });
      }
      if (hasFeature(actor, /inspiración bárdica/i) && (dist === null || dist <= 18)) {
        count += 1;
        const cnt = useCounter('bardic-inspiration', actor);
        addAction(root, close, { icon: '🎵', label: 'Inspiración bárdica', sub: cnt ? `${cnt.remaining}/${cnt.max}` : '18 m', onClick: () => applyBardicInspirationInteraction(actor, target) });
      }
      const lay = inMelee ? getUniversalClassActions(actor).find(a => a.id === 'cls-lay-on-hands') : null;
      if (lay) { count += 1; addAction(root, close, { icon: '✋', label: 'Imposición de manos', sub: 'Toque', onClick: () => executeUniversalClassAction(actor, lay, { target }) }); }
      if (inMelee && hasHealingPotion(actor)) {
        count += 1;
        addAction(root, close, { icon: '✚', label: 'Dar Poción de curación', sub: '2d4+2 · Toque', onClick: () => { state.currentTargetId = target.id; inspectCombatant(actor.id); openActionModal({ name: 'Poción de curación', kind: 'bonus', isPotion: true }); } });
      }
    } else {
      if (weapons.length || inMelee) {
        addSection(root, 'Atacar (en alcance)');
        weapons.forEach(({ w, idx, tac }) => {
          count += 1;
          const tag = tac.rangeStatus === 'long' ? 'Largo (Desv.)' : tac.usingRanged ? `${signed(w.attack)} · Dist.` : `${signed(w.attack)} · ${w.damage}`;
          addAction(root, close, { icon: tac.usingRanged ? '🏹' : '⚔', label: w.name, sub: tag, onClick: () => triggerWeaponAttack(actor, target, idx) });
        });
        if (inMelee) {
          count += 1;
          addAction(root, close, { icon: '👊', label: 'Ataque sin armas', sub: '1,5 m', onClick: () => {
            state.currentTargetId = target.id;
            if (state.activeTurnId === actor.id) { clearMapTargeting(); Object.assign(uiState.mapCombat, { unarmedMode: 'damage', targetId: target.id }); notify('map'); }
            else { inspectCombatant(actor.id); openActionModal({ name: 'Ataque sin armas', kind: 'action' }); }
          } });
        }
      }
      if (hasHuntersMark(actor) && (dist === null || dist <= 27)) {
        count += 1;
        addAction(root, close, { icon: '◎', label: 'Marca del cazador', sub: '+1d6 · 27 m', onClick: () => triggerSpellOnTarget(actor, target, 'Marca del cazador') });
      }
      if (spells.length) {
        addSection(root, 'Conjuros ofensivos en alcance');
        spells.slice(0, 6).forEach(({ name, meta }) => {
          count += 1;
          addAction(root, close, { icon: '✧', label: name, sub: meta.level === 0 ? 'Truco' : `Nv.${meta.level}`, onClick: () => triggerSpellOnTarget(actor, target, name) });
        });
      }
      if (inMelee) {
        count += 1;
        addAction(root, close, { icon: '🤝', label: 'Ayudar contra este enemigo', sub: '≤1,5 m', onClick: () => applyHelpInteraction(actor, target) });
      }
    }
    if (!count) addNote(root, `⛔ Ningún arma, conjuro ni ayuda llega a ${dist != null ? `${formatMeters(dist)} m` : 'esta distancia'}.`);
  });
}
