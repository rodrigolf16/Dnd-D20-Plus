import { getEffectiveAc } from '../../domain/combat/condition-rules.js';
import { emitToast, getState, notify, saveState, uiState } from '../../application/store/encounter-store.js';
import { cloneEnemy, removeCombatant } from '../../application/use-cases/combatant-crud.js';
import { reviveCombatant } from '../../application/use-cases/hp-actions.js';
import { addMapMarker, placeReserveEnemyAt } from '../../application/use-cases/map-actions.js';
import { advanceToTurn, inspectCombatant } from '../../application/use-cases/turn-flow.js';
import { focusPlayerCameraAt } from '../../application/use-cases/tv-remote-actions.js';
import { $ } from '../shared/dom.js';
import { openHpDialog } from '../controllers/combat-controls-controller.js';
import { openAddEnemyDialog, openEditCombatantDialog } from '../controllers/combatant-modals-controller.js';
import { openSavePromptMenuAt } from '../controllers/save-prompt-controller.js';
import { openCharacterSheetDialog } from '../renderers/sheet-init-renderer.js';
import { startPinInteractionPick } from './dm-map-pin-pick.js';
import { fitMapToViewport, setMapTool } from './dm-map-viewport.js';

const LIGHT_CYCLE = ['none', 'torch', 'lantern'];
const LIGHT_LABELS = { none: 'Sin luz', torch: 'Antorcha (6/12m)', lantern: 'Linterna (9/18m)', candle: 'Vela', daylight: 'Luz del día' };

function addHeader(root, title, sub = '') {
  const hd = document.createElement('div');
  hd.className = 'map-ctx-head';
  const b = document.createElement('b');
  b.textContent = title;
  hd.append(b);
  if (sub) {
    const s = document.createElement('small');
    s.textContent = sub;
    hd.append(s);
  }
  root.append(hd);
}

function addDivider(root) {
  const hr = document.createElement('div');
  hr.className = 'map-ctx-sep';
  root.append(hr);
}

function addItem(root, closeMenu, { icon, label, danger = false, positive = false, onClick }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `map-ctx-item${danger ? ' is-danger' : ''}${positive ? ' is-positive' : ''}`;
  btn.setAttribute('role', 'menuitem');
  btn.innerHTML = '<span class="map-ctx-ico" aria-hidden="true"></span><span></span>';
  btn.querySelector('.map-ctx-ico').textContent = icon;
  btn.querySelector('span:last-child').textContent = label;
  btn.addEventListener('click', () => { closeMenu(); onClick(); });
  root.append(btn);
}

export function buildTokenMenu(root, c, closeMenu, coords = { clientX: 200, clientY: 160 }) {
  const state = getState();
  const tok = state.map?.tokens?.[c.id];
  if (!tok) return;
  const isEnemy = c.type === 'enemy';
  const isFallen = Boolean(c.defeated || (Number(c.hp) || 0) <= 0);
  const combatAssist = Boolean(state.map?.combatAssistMode);
  const curLight = tok.light || 'none';
  const nextLight = LIGHT_CYCLE[(LIGHT_CYCLE.indexOf(curLight) + 1) % LIGHT_CYCLE.length];
  const item = opts => addItem(root, closeMenu, opts);

  addHeader(root, c.name, `${isFallen ? '☠ Caído · ' : ''}PG ${c.hp}/${c.maxHp} · CA ${getEffectiveAc(c)}`);
  if (isFallen) {
    item({ icon: '✨', label: 'Revivir (1 PG)', positive: true, onClick: () => reviveCombatant(c, 1) });
    addDivider(root);
  }
  if (combatAssist) {
    item({ icon: '⚔', label: 'Atacar / Ayudar / Conjuro a…', positive: !isFallen, onClick: () => startPinInteractionPick(c) });
  }
  item({
    icon: '🛡', label: 'Pedir tirada de salvación…', positive: !combatAssist && !isFallen,
    onClick: () => openSavePromptMenuAt(c, coords.clientX, coords.clientY)
  });
  if (combatAssist) {
    item({
      icon: '🎯', label: 'Marcar como objetivo',
      onClick: () => {
        state.currentTargetId = c.id;
        uiState.mapCombat.targetId = c.id;
        notify('map');
        emitToast(`Objetivo marcado: ${c.name}`);
      }
    });
  }
  item({ icon: '⏭', label: 'Pasar turno aquí', onClick: () => advanceToTurn(c.id) });
  item({ icon: '♥', label: 'Ajustar vida (PG)', onClick: () => { inspectCombatant(c.id); openHpDialog(c.id); } });
  item({ icon: '✎', label: 'Editar stats y ficha', onClick: () => openEditCombatantDialog(c.id, { openStats: true }) });
  item({
    icon: tok.hidden ? '👁' : '◌',
    label: tok.hidden ? 'Mostrar en el TV' : 'Ocultar del TV (solo DM)',
    onClick: () => {
      tok.hidden = !tok.hidden;
      saveState('map');
      emitToast(tok.hidden ? `${c.name} oculto en el TV` : `${c.name} visible en el TV`);
    }
  });
  item({
    icon: '🔥', label: `Luz: ${LIGHT_LABELS[curLight] || 'Activa'} → ${LIGHT_LABELS[nextLight]}`,
    onClick: () => { tok.light = nextLight; saveState('map'); emitToast(`${c.name}: ${LIGHT_LABELS[nextLight]}`); }
  });
  item({
    icon: '📐', label: (tok.size || 1) >= 2 ? 'Tamaño normal (1×1)' : 'Tamaño grande (2×2)',
    onClick: () => { tok.size = (tok.size || 1) >= 2 ? 1 : 2; saveState('map'); emitToast(`${c.name}: tamaño ${tok.size}×${tok.size}`); }
  });
  item({ icon: '📋', label: 'Ver ficha completa', onClick: () => { inspectCombatant(c.id); openCharacterSheetDialog(); } });
  if (isEnemy) {
    addDivider(root);
    item({ icon: '⧉', label: 'Duplicar al lado', positive: true, onClick: () => cloneEnemy(c.id, { placeAdjacent: true }) });
    item({ icon: '📦', label: 'Duplicar en Reserva', onClick: () => cloneEnemy(c.id) });
    item({
      icon: '↩', label: 'Sacar del mapa (a Reserva)',
      onClick: () => { tok.staged = true; tok.hidden = true; saveState('all'); emitToast(`${c.name} retirado a la Reserva`); }
    });
  }
  addDivider(root);
  item({
    icon: '🗑', label: isEnemy ? 'Eliminar del mapa y encuentro' : 'Eliminar personaje',
    danger: true,
    onClick: () => removeCombatant(c.id, msg => confirm(msg))
  });
}

export function buildMarkerMenu(root, mk, closeMenu) {
  const item = opts => addItem(root, closeMenu, opts);
  addHeader(root, `${mk.icon || '📍'} ${mk.label || 'Pin'}`, mk.dmOnly ? 'Solo visible para DM' : 'Visible en el TV');
  item({
    icon: mk.dmOnly ? '👁' : '🔒',
    label: mk.dmOnly ? 'Mostrar pin en el TV' : 'Ocultar pin (solo DM)',
    onClick: () => {
      mk.dmOnly = !mk.dmOnly;
      saveState('map');
      emitToast(mk.dmOnly ? 'Pin oculto para los jugadores' : 'Pin visible en el TV');
    }
  });
  addDivider(root);
  item({
    icon: '🗑', label: 'Eliminar pin', danger: true,
    onClick: () => {
      const m = getState().map;
      m.markers = (m.markers || []).filter(x => x.id !== mk.id);
      saveState('map');
      emitToast(`Pin «${mk.label || 'Pin'}» eliminado`);
    }
  });
}

export function buildGroundMenu(root, stagePt, closeMenu) {
  const state = getState();
  const m = state.map;
  const item = opts => addItem(root, closeMenu, opts);
  const staged = state.combatants.filter(c => c.type === 'enemy' && m.tokens?.[c.id]?.staged);
  const reveal = $('#mapRevealOnDropCheck') ? $('#mapRevealOnDropCheck').checked : true;

  addHeader(root, '🗺 Mapa táctico', 'Acciones rápidas en este punto');
  if (staged.length) {
    staged.slice(0, 3).forEach(en => {
      item({
        icon: '📦', label: `Traer de Reserva aquí: ${en.name}`, positive: true,
        onClick: () => placeReserveEnemyAt(en.id, stagePt.x, stagePt.y, reveal)
      });
    });
    addDivider(root);
  }
  item({ icon: '＋', label: 'Añadir enemigo aquí', onClick: () => openAddEnemyDialog({ stagePt, stageInReserve: false }) });
  item({ icon: '◎', label: 'Enfocar TV aquí', onClick: () => focusPlayerCameraAt(stagePt.x, stagePt.y) });
  item({
    icon: '🔥', label: 'Colocar antorcha aquí (luz TV)',
    onClick: () => addMapMarker({ label: 'Antorcha', icon: '🔥', color: '#e5a44d', dmOnly: false, x: stagePt.x, y: stagePt.y })
  });
  item({
    icon: '📍', label: 'Colocar pin aquí…',
    onClick: () => {
      const lbl = prompt('Etiqueta del pin:', 'Punto de interés');
      if (lbl == null || !lbl.trim()) return;
      addMapMarker({ label: lbl.trim(), icon: '📍', color: '#d3b878', dmOnly: false, x: stagePt.x, y: stagePt.y });
    }
  });
  addDivider(root);
  item({ icon: '📏', label: 'Medir distancia', onClick: () => setMapTool('measure') });
  item({
    icon: '🏰', label: m.dmDungeonVision ? 'Desactivar Modo Mazmorra' : 'Activar Modo Mazmorra',
    onClick: () => $('#mapDungeonVisionBtn')?.click()
  });
  item({ icon: '⛶', label: 'Encuadrar mapa', onClick: () => { fitMapToViewport(); saveState(); } });
}
