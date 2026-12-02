import { getEffectiveAc } from '../../domain/combat/condition-rules.js';
import {
  activeTurnCombatant,
  getState,
  isViewingActiveTurn,
  notify,
  uiState,
  viewed
} from '../../application/store/encounter-store.js';
import { toggleFreeObjectInteraction } from '../../application/use-cases/class-actions.js';
import { advanceToTurn, inspectCombatant, restoreTurnResources } from '../../application/use-cases/turn-flow.js';
import { openCharacterSheetDialog } from '../renderers/sheet-init-renderer.js';
import { $ } from '../shared/dom.js';
import { buildActorVitalsBlock, buildDiceStrip } from './dm-map-actor-vitals.js';
import { renderBasicMapActorPanel } from './dm-map-basic-panel.js';
import { renderHudActionChips } from './dm-map-combat-chips.js';

export function clearMapTargeting() {
  uiState.mapCombat.weaponIdx = null;
  uiState.mapCombat.spellName = null;
  uiState.mapCombat.unarmedMode = null;
  uiState.mapCombat.attackMode = 'normal';
}

function makeGem(text, cls = '', title = '', onClick = null) {
  const el = document.createElement(onClick ? 'button' : 'span');
  if (onClick) el.type = 'button';
  el.className = `bg3-gem ${cls}${onClick ? ' clickable' : ''}`.trim();
  el.textContent = text;
  if (title) el.title = title;
  if (onClick) el.addEventListener('click', onClick);
  return el;
}

function buildInspectStrip(state, c) {
  const strip = document.createElement('div');
  strip.className = 'left-inspect-strip';
  strip.innerHTML = '<span>👁 Viendo (no es turno)</span><div class="left-inspect-btns"></div>';
  const actBtns = strip.querySelector('.left-inspect-btns');
  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.textContent = '↩ Turno';
  backBtn.title = 'Volver al jugador en turno';
  backBtn.addEventListener('click', () => inspectCombatant(state.activeTurnId));
  const passBtn = document.createElement('button');
  passBtn.type = 'button';
  passBtn.textContent = '▶ Activar';
  passBtn.title = 'Pasar turno a este personaje';
  passBtn.addEventListener('click', () => advanceToTurn(c.id));
  actBtns.append(backBtn, passBtn);
  return strip;
}

function buildActorHead(c, state, viewingActive) {
  const head = document.createElement('div');
  head.className = 'left-actor-head';
  const ring = document.createElement('div');
  ring.className = `left-portrait${viewingActive ? '' : ' is-inspected'}`;
  if (c.avatar) {
    const img = document.createElement('img');
    img.src = c.avatar;
    img.alt = c.name;
    img.onerror = () => { img.remove(); ring.textContent = c.name.slice(0, 1).toUpperCase(); };
    ring.append(img);
  } else {
    ring.textContent = c.name.slice(0, 1).toUpperCase();
  }
  const meta = document.createElement('div');
  meta.className = 'left-actor-meta';
  meta.innerHTML = '<b></b><small></small>';
  meta.querySelector('b').textContent = c.name;
  meta.querySelector('small').textContent = `R${state.round} · ${c.className || (c.type === 'enemy' ? 'Adversario' : 'PJ')}`;
  const ac = document.createElement('span');
  ac.className = 'left-ac-pill';
  ac.textContent = `🛡 ${getEffectiveAc(c)}`;
  head.append(ring, meta, ac);
  return head;
}

export function renderMapCombatHud() {
  const root = $('#mapCombatHud');
  if (!root) return;
  const state = getState();
  const c = viewed() || activeTurnCombatant();
  if (!c) { root.replaceChildren(); return; }

  const viewingActive = isViewingActiveTurn();
  const inspectStrip = !viewingActive ? buildInspectStrip(state, c) : null;
  const head = buildActorHead(c, state, viewingActive);
  const vitals = buildActorVitalsBlock(c, state);

  if (!state.map?.combatAssistMode) {
    renderBasicMapActorPanel(root, { c, state, viewingActive, head, vitals, inspectStrip });
    return;
  }

  const mc = uiState.mapCombat;
  const ts = c.turnState || { action: true, bonus: true, reaction: true, freeObject: true };
  const atkLeft = c.turnAttacksRemaining ?? 1;
  const actionAvail = ts.action || (c.attackSequenceOpen && atkLeft > 0);
  root.replaceChildren();

  if (inspectStrip) root.append(inspectStrip);
  root.append(head, vitals);

  const gems = document.createElement('div');
  gems.className = 'left-gems-grid';
  gems.append(
    makeGem(`● Acción (${atkLeft}/${c.turnMaxAttacks || 1})`, `action${actionAvail ? '' : ' spent'}`, 'Acción principal'),
    makeGem('▲ Adicional', `bonus${ts.bonus ? '' : ' spent'}`, 'Acción adicional'),
    makeGem('✦ Reacción', `reaction${ts.reaction ? '' : ' spent'}`, 'Reacción disponible'),
    makeGem(c.turnSpellSlotSpent ? '✧ Espacio 0/1' : '✧ Espacio 1/t', c.turnSpellSlotSpent ? 'spent' : '', 'Máx. 1 espacio/turno'),
    makeGem('🖐 Objeto', ts.freeObject !== false ? '' : 'spent', 'Interacción gratuita', () => toggleFreeObjectInteraction(c))
  );
  root.append(gems);

  const activeActor = activeTurnCombatant();
  const spellCount = (viewingActive ? c : activeActor)?.spells?.names?.length || 0;
  const tabs = document.createElement('div');
  tabs.className = 'left-tabs-row';
  [
    ['weapons', '⚔ Armas', 'Armas equipadas en mano'],
    ['bonus', '★ Clase', 'Habilidades de clase y adicionales'],
    ['spells', `✧ Conjuros${spellCount ? ` (${spellCount})` : ''}`, 'Mostrar conjuros'],
    ['standard', '📋 Estándar', 'Acciones estándar'],
    ['unarmed', '👊 Sin armas', 'Ataque sin armas']
  ].forEach(([key, label, title]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `left-tab-btn${mc.tab === key ? ' active' : ''}`;
    b.textContent = label;
    b.title = title;
    b.addEventListener('click', () => { mc.tab = key; notify('map'); });
    tabs.append(b);
  });
  root.append(tabs);

  const tiles = document.createElement('div');
  tiles.className = 'left-actions-scroll';
  if (viewingActive) {
    renderHudActionChips({ chips: tiles, c, state, ts, actionAvail, clearTargeting: clearMapTargeting });
  } else if (activeActor) {
    const actTs = activeActor.turnState || ts;
    const actAtkLeft = activeActor.turnAttacksRemaining ?? 1;
    const actAvail = actTs.action || (activeActor.attackSequenceOpen && actAtkLeft > 0);
    const note = document.createElement('div');
    note.className = 'left-inspect-note';
    note.textContent = `Movimientos del turno activo (${activeActor.name}):`;
    tiles.append(note);
    renderHudActionChips({ chips: tiles, c: activeActor, state, ts: actTs, actionAvail: actAvail, clearTargeting: clearMapTargeting });
  }
  if (!tiles.children.length) tiles.append(makeGem('Sin opciones en esta pestaña', 'spent'));
  root.append(tiles);

  if (mc.diceOpen) root.append(buildDiceStrip(c));

  const foot = document.createElement('div');
  foot.className = 'left-foot';
  const sheetBtn = document.createElement('button');
  sheetBtn.type = 'button'; sheetBtn.className = 'outline-btn'; sheetBtn.textContent = '📋 Ficha';
  sheetBtn.addEventListener('click', () => openCharacterSheetDialog());
  const diceBtn = document.createElement('button');
  diceBtn.type = 'button'; diceBtn.className = `outline-btn${mc.diceOpen ? ' tool-active' : ''}`; diceBtn.textContent = '🎲 Dados';
  diceBtn.addEventListener('click', () => { mc.diceOpen = !mc.diceOpen; notify('map'); });
  const rstBtn = document.createElement('button');
  rstBtn.type = 'button'; rstBtn.className = 'outline-btn'; rstBtn.textContent = '↺ Turno';
  rstBtn.addEventListener('click', () => restoreTurnResources());
  foot.append(sheetBtn, diceBtn, rstBtn);
  root.append(foot);
}
