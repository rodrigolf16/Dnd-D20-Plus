import { formatMeters } from '../../domain/shared/formatters.js';
import { getEffectiveAc, getEffectiveSpeed } from '../../domain/combat/condition-rules.js';
import { activeTurnCombatant, getState, notify, postVttMessage, uiState } from '../../application/store/encounter-store.js';
import { toggleFreeObjectInteraction } from '../../application/use-cases/class-actions.js';
import { nextTurn, restoreTurnResources } from '../../application/use-cases/turn-flow.js';
import { openCharacterSheetDialog } from '../renderers/sheet-init-renderer.js';
import { isDiceSoundMuted, toggleDiceSoundMuted } from '../dice3d/dice-audio.js';
import { rollDice3D } from '../dice3d/dice-tray-overlay.js';
import { $ } from '../shared/dom.js';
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

export function renderMapCombatHud() {
  const root = $('#mapCombatHud');
  if (!root) return;
  const state = getState();
  const c = activeTurnCombatant();
  if (!c) { root.replaceChildren(); return; }

  const mc = uiState.mapCombat;
  const ts = c.turnState || { action: true, bonus: true, reaction: true, freeObject: true };
  const maxSpd = getEffectiveSpeed(c, state.round);
  const atkLeft = c.turnAttacksRemaining ?? 1;
  const actionAvail = ts.action || (c.attackSequenceOpen && atkLeft > 0);
  const hpPct = c.maxHp > 0 ? (c.hp / c.maxHp) * 100 : 0;

  root.replaceChildren();

  // 1. Left Column: BG3 Portrait Medallion + HP/AC + Ficha
  const leftCol = document.createElement('div');
  leftCol.className = 'bg3-portrait-col';
  const ring = document.createElement('div');
  ring.className = 'bg3-portrait-ring';
  if (c.avatar) {
    const img = document.createElement('img');
    img.src = c.avatar; img.alt = c.name;
    ring.append(img);
  } else {
    ring.textContent = c.name.slice(0, 1).toUpperCase();
  }
  const acBadge = document.createElement('span');
  acBadge.className = 'bg3-ac-badge';
  acBadge.textContent = `🛡${getEffectiveAc(c)}`;
  ring.append(acBadge);

  const meta = document.createElement('div');
  meta.className = 'bg3-actor-meta';
  meta.innerHTML = '<b></b><small></small><div class="bg3-hp-pill"></div>';
  meta.querySelector('b').textContent = c.name;
  meta.querySelector('small').textContent = `R${state.round} · ${c.className || 'Adversario'}`;
  const hpPill = meta.querySelector('.bg3-hp-pill');
  hpPill.classList.toggle('low', hpPct <= 30);
  hpPill.textContent = `♥ ${c.hp}/${c.maxHp}${c.tempHp ? ` +${c.tempHp}T` : ''}`;
  const sheetMini = document.createElement('button');
  sheetMini.type = 'button'; sheetMini.className = 'bg3-die-btn'; sheetMini.style.marginTop = '4px';
  sheetMini.textContent = '📋 Ficha';
  sheetMini.addEventListener('click', () => openCharacterSheetDialog());
  meta.append(sheetMini);
  leftCol.append(ring, meta);

  // 2. Center Column: Resource Gems + Quick 3D Dice + Tabs + BG3 Square Tiles
  const centerCol = document.createElement('div');
  centerCol.className = 'bg3-center-col';

  const resRow = document.createElement('div');
  resRow.className = 'bg3-resources-row';
  const gems = document.createElement('div');
  gems.className = 'bg3-gems';
  gems.append(
    makeGem(`● Acción (${atkLeft}/${c.turnMaxAttacks || 1})`, `action${actionAvail ? '' : ' spent'}`, 'Acción principal PHB 2024'),
    makeGem('▲ Adicional', `bonus${ts.bonus ? '' : ' spent'}`, 'Acción adicional (1/turno)'),
    makeGem('✦ Reacción', `reaction${ts.reaction ? '' : ' spent'}`, 'Reacción disponible'),
    makeGem(`⌁ ${formatMeters(c.turnMovement ?? maxSpd)}/${formatMeters(maxSpd)} m`, `move${(c.turnMovement ?? 0) > 0 ? '' : ' spent'}`, 'Distancia restante en cuadrícula'),
    makeGem(c.turnSpellSlotSpent ? '✧ Espacio 0/1' : '✧ Espacio 1/t', c.turnSpellSlotSpent ? 'spent' : '', 'Regla PHB 2024 (p. 236): máx. 1 espacio/turno'),
    makeGem('🖐 Objeto', ts.freeObject !== false ? '' : 'spent', 'Interacción gratuita (p. 20)', () => toggleFreeObjectInteraction(c))
  );

  const quickDice = document.createElement('div');
  quickDice.className = 'bg3-quick-dice';
  [20, 12, 10, 8, 6, 4].forEach(sides => {
    const db = document.createElement('button');
    db.type = 'button'; db.className = 'bg3-die-btn'; db.textContent = `d${sides}`;
    db.title = `Lanzar 1d${sides} en 3D sobre el tablero`;
    db.addEventListener('click', () => rollDice3D({
      dice: [{ sides, count: 1 }],
      label: `${c.name} · 1d${sides}`,
      theme: sides === 20 ? 'gold' : 'obsidian',
      onBroadcast: spec => postVttMessage({ type: 'DICE_3D_ROLL', spec })
    }));
    quickDice.append(db);
  });
  const muteBtn = document.createElement('button');
  muteBtn.type = 'button'; muteBtn.className = 'bg3-die-btn';
  muteBtn.textContent = isDiceSoundMuted() ? '🔇' : '🔊';
  muteBtn.title = 'Activar/silenciar sonido de dados 3D';
  muteBtn.addEventListener('click', () => { muteBtn.textContent = toggleDiceSoundMuted() ? '🔇' : '🔊'; });
  quickDice.append(muteBtn);
  resRow.append(gems, quickDice);

  const tabsBar = document.createElement('div');
  tabsBar.className = 'bg3-tabs-bar';
  [
    ['weapons', '⚔ Armas'],
    ['bonus', '★ Clase / Adic.'],
    ['spells', `✧ Conjuros${c.spells?.names?.length ? ` (${c.spells.names.length})` : ''}`],
    ['standard', '📋 Estándar'],
    ['unarmed', '👊 Sin armas']
  ].forEach(([key, label]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `hud-tab-btn${mc.tab === key ? ' active' : ''}`;
    b.textContent = label;
    b.addEventListener('click', () => { mc.tab = key; notify('map'); });
    tabsBar.append(b);
  });

  const tiles = document.createElement('div');
  tiles.className = 'bg3-tiles-grid';
  renderHudActionChips({ chips: tiles, c, state, ts, actionAvail, clearTargeting: clearMapTargeting });
  if (!tiles.children.length) tiles.append(makeGem('Sin opciones en esta pestaña', 'spent'));

  centerCol.append(resRow, tabsBar, tiles);

  // 3. Right Column: Iconic BG3 Circular End Turn Button + Quick DM Buttons
  const rightCol = document.createElement('div');
  rightCol.className = 'bg3-end-col';
  const endBtn = document.createElement('button');
  endBtn.type = 'button'; endBtn.className = 'bg3-end-turn-btn';
  endBtn.innerHTML = '<span>⏳</span><div>FIN DE<br>TURNO</div>';
  endBtn.title = 'Finalizar turno actual y pasar al siguiente en iniciativa';
  endBtn.addEventListener('click', () => { clearMapTargeting(); nextTurn(); });

  const miniRow = document.createElement('div');
  miniRow.className = 'bg3-end-mini-row';
  const rstBtn = document.createElement('button');
  rstBtn.type = 'button'; rstBtn.textContent = '↺ Turno'; rstBtn.title = 'Restaurar recursos del turno';
  rstBtn.addEventListener('click', () => restoreTurnResources());
  const addEBtn = document.createElement('button');
  addEBtn.type = 'button'; addEBtn.textContent = '＋ Enem.'; addEBtn.title = 'Añadir adversario';
  addEBtn.addEventListener('click', () => $('#addCombatant')?.click());
  miniRow.append(rstBtn, addEBtn);
  rightCol.append(endBtn, miniRow);

  root.append(leftCol, centerCol, rightCol);
}
