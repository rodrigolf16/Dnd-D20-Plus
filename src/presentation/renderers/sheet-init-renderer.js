import { formatMeters, signed } from '../../domain/shared/formatters.js';
import { featureDescription } from '../../domain/combat/combatant-features.js';
import { getSpellMeta } from '../../domain/combat/spell-rules.js';
import { byId, getState, viewed } from '../../application/store/encounter-store.js';
import { $, $$, openDialog } from '../shared/dom.js';

let sheetTabsWired = false;
let currentSheetTab = 'summary';

function buildSheetTabsData(c) {
  const summary = [
    ['Resumen', `${c.species || '—'} · ${c.background || 'Sin trasfondo'}`, `PG ${c.hp}/${c.maxHp} · CA ${c.ac ?? '—'} · Velocidad ${formatMeters(c.speed)} m · Iniciativa ${signed(c.initiative || 0)}`]
  ];
  if (c.stats && Object.keys(c.stats).length) summary.push(['Características', ...Object.entries(c.stats).map(([k, v]) => `${k}: ${v}`)]);
  if (c.saves && Object.keys(c.saves).length) summary.push(['Salvaciones', ...Object.entries(c.saves).map(([k, v]) => `${k} ${signed(v)}`)]);
  if (c.skills && Object.keys(c.skills).length) summary.push(['Habilidades', ...Object.entries(c.skills).map(([k, v]) => `${k} ${signed(v)}`)]);

  const traits = [];
  if (c.features?.length) traits.push(['Rasgos', ...c.features.map(f => `${f} — ${featureDescription(f, c)}`)]);
  if (c.feats?.length) traits.push(['Dotes', ...c.feats.map(f => `${f} — ${featureDescription(f, c)}`)]);

  const combat = [];
  if (c.masteries?.length) combat.push(['Maestrías activas (sesión)', ...c.masteries]);
  if (c.weapons?.length) combat.push(['Armas', ...c.weapons.map(w => `${w.name} (${w.attack != null ? signed(w.attack) : 'sin tirada'} · ${w.damage} ${w.type || ''}${w.mastery ? ` · ${w.mastery}` : ''})`)]);
  if (c.spells?.names?.length) {
    const slots = Object.entries(c.spells).filter(([k]) => /^level\d+Slots$/.test(k)).map(([k, v]) => `Nv.${k.replace('level', '').replace('Slots', '')}: ${v}`).join(', ');
    combat.push([`Conjuros (CD ${c.spells.saveDc ?? '—'} · Ataque ${signed(c.spells.attack || 0)}${slots ? ` · Espacios ${slots}` : ''})`, ...c.spells.names.map(s => `${s} (Nv.${getSpellMeta(s).level}): ${getSpellMeta(s).desc}`)]);
  }

  const gear = [];
  if (c.equipment?.length) gear.push(['Equipo', ...c.equipment]);
  if (c.proficiencies?.length || c.languages?.length) gear.push(['Competencias e idiomas', ...(c.proficiencies || []), ...(c.languages || [])]);
  if (c.companion) gear.push(['Compañero', c.companion]);
  if (c.details?.length) gear.push(['Trasfondo y personalidad', ...c.details]);

  return { summary, traits, combat, gear };
}

function renderSheetTab(tab) {
  currentSheetTab = tab;
  $$('#sheetTabsBar .dm-tab-btn').forEach(btn => {
    const active = btn.dataset.sheetTab === tab;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  const content = $('#sheetContent');
  if (!content) return;
  content.replaceChildren();
  const sections = buildSheetTabsData(viewed())[tab] || [];
  if (!sections.length) {
    const empty = document.createElement('p');
    empty.textContent = 'Sin datos registrados en esta sección.';
    content.append(empty);
    return;
  }
  sections.forEach(([title, ...items]) => {
    if (!items.length) return;
    const box = document.createElement('section');
    box.innerHTML = '<h3></h3><ul></ul>';
    box.querySelector('h3').textContent = title;
    items.filter(Boolean).forEach(item => {
      const li = document.createElement('li');
      li.textContent = item;
      box.querySelector('ul').append(li);
    });
    content.append(box);
  });
}

export function openCharacterSheetDialog() {
  const c = viewed();
  $('#sheetTitle').textContent = `${c.name} · ${c.className || 'Combatiente'}`;
  if (!sheetTabsWired) {
    sheetTabsWired = true;
    $$('#sheetTabsBar .dm-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => renderSheetTab(btn.dataset.sheetTab));
    });
  }
  renderSheetTab('summary');
  $('#openSessionPrepFromSheetBtn').hidden = c.type === 'enemy';
  $('#exportPortraitFromSheetBtn').hidden = !c.avatar;
  openDialog($('#sheetDialog'), { mode: 'drawer' });
}

export function syncInitInputsToState() {
  $$('#initEditList input').forEach(inp => {
    const c = byId(inp.dataset.id);
    if (!c) return;
    const val = inp.value.trim();
    if (val === '') c.initiativeRoll = null;
    else if (Number.isFinite(Number(val))) c.initiativeRoll = Number(val);
  });
}

export function renderInitiativeEditorRows() {
  const state = getState();
  const list = $('#initEditList');
  list.replaceChildren();
  state.combatants.forEach((c, idx) => {
    const row = document.createElement('div');
    row.className = 'init-edit-row';
    row.innerHTML = '<div><b></b><small></small></div><input type="number" inputmode="numeric" step="1" data-enter-next><div class="init-move-btns"><button type="button" class="up-btn" title="Subir" aria-label="Subir en el orden de iniciativa">↑</button><button type="button" class="down-btn" title="Bajar" aria-label="Bajar en el orden de iniciativa">↓</button></div>';
    row.querySelector('b').textContent = c.name;
    row.querySelector('small').textContent = `${c.type === 'enemy' ? 'Adversario' : c.className} · Mod ${signed(c.initiative || 0)}`;

    const inp = row.querySelector('input');
    inp.dataset.id = c.id;
    inp.value = c.initiativeRoll != null ? String(c.initiativeRoll) : '';
    inp.placeholder = `Mod ${signed(c.initiative || 0)}`;
    inp.setAttribute('aria-label', `Iniciativa de ${c.name}`);
    inp.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const all = $$('#initEditList input');
      const next = all[idx + 1];
      if (next) { next.focus(); next.select(); }
      else $('#saveAllInitiatives')?.click();
    });

    const upBtn = row.querySelector('.up-btn');
    const downBtn = row.querySelector('.down-btn');
    upBtn.setAttribute('aria-label', `Subir a ${c.name}`);
    downBtn.setAttribute('aria-label', `Bajar a ${c.name}`);
    upBtn.disabled = idx === 0;
    downBtn.disabled = idx === state.combatants.length - 1;
    upBtn.addEventListener('click', () => {
      syncInitInputsToState();
      if (idx > 0) {
        [state.combatants[idx - 1], state.combatants[idx]] = [state.combatants[idx], state.combatants[idx - 1]];
        renderInitiativeEditorRows();
      }
    });
    downBtn.addEventListener('click', () => {
      syncInitInputsToState();
      if (idx < state.combatants.length - 1) {
        [state.combatants[idx + 1], state.combatants[idx]] = [state.combatants[idx], state.combatants[idx + 1]];
        renderInitiativeEditorRows();
      }
    });
    list.append(row);
  });
}

export function openInitiativeEditorDialog() {
  renderInitiativeEditorRows();
  openDialog($('#initiativeDialog'), { focusSelector: '#initEditList input', selectText: true });
}
