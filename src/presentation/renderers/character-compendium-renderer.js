import { signed } from '../../domain/shared/formatters.js';
import { featureDescription } from '../../domain/combat/combatant-features.js';
import { formatWeaponRangeLabel } from '../../domain/combat/attack-rules.js';
import { getSpellMeta } from '../../domain/combat/spell-rules.js';
import { getState, viewed } from '../../application/store/encounter-store.js';
import { $, $$ } from '../shared/dom.js';

let searchQuery = '';
let scopeMode = 'current'; // 'current' | 'party' | 'char:<id>'
let categoryFilter = 'all';
let showAllEntries = false;

function normalizeText(str) {
  return String(str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function buildCharacterCompendiumEntries(c) {
  if (!c) return [];
  const entries = [];
  const owner = c.name || '';

  (c.spells?.names || []).forEach(name => {
    const meta = getSpellMeta(name);
    entries.push({
      cat: 'spells', tag: meta.level === 0 ? 'Truco' : `Conjuro Nv.${meta.level}`,
      owner, title: name,
      meta: `${meta.range ? `${meta.range} m` : 'Lanzador'}${meta.concentration ? ' · ◎ Conc.' : ''}${meta.damage ? ` · ${meta.damage}` : ''}`,
      desc: meta.desc || 'Conjuro PHB 2024.'
    });
  });

  (c.features || []).forEach(f => {
    entries.push({ cat: 'features', tag: 'Rasgo', owner, title: f, meta: c.className || 'Clase/Especie', desc: featureDescription(f, c) });
  });

  (c.feats || []).forEach(f => {
    entries.push({ cat: 'feats', tag: 'Dote', owner, title: f, meta: 'Dote 2024', desc: featureDescription(f, c) });
  });

  (c.weapons || []).forEach(w => {
    entries.push({
      cat: 'weapons', tag: w.equipped === true ? '✋ En mano' : 'Arma', owner, title: w.name,
      meta: `${w.attack != null ? `Atq ${signed(w.attack)} · ` : ''}${w.damage || ''} · ${formatWeaponRangeLabel(w)}${w.mastery ? ` · ★ ${w.mastery}` : ''}`,
      desc: (w.tags || []).join(', ') || w.type || 'Arma equipada o en mochila.'
    });
  });

  Object.entries(c.skills || {}).forEach(([k, v]) => {
    entries.push({ cat: 'skills', tag: 'Habilidad', owner, title: `${k} ${signed(v)}`, meta: `Bono ${signed(v)}`, desc: `Tirada: 1d20 ${signed(v)}` });
  });

  Object.entries(c.saves || {}).forEach(([k, v]) => {
    entries.push({ cat: 'skills', tag: 'Salvación', owner, title: `Salvación ${k} ${signed(v)}`, meta: `Bono ${signed(v)}`, desc: `Tirada de salvación de ${k}` });
  });

  const eqItems = Array.isArray(c.inventoryItems) && c.inventoryItems.length
    ? c.inventoryItems.map(i => `${i.name} ×${i.qty}`)
    : (c.equipment || []);
  eqItems.forEach(eq => {
    entries.push({ cat: 'equipment', tag: 'Equipo', owner, title: eq, meta: 'Inventario', desc: '' });
  });

  if (c.coins) {
    const coinsTxt = `PO:${c.coins.gp || 0} · PP:${c.coins.sp || 0} · PC:${c.coins.cp || 0} · PPT:${c.coins.pp || 0}`;
    entries.push({ cat: 'equipment', tag: 'Monedas', owner, title: 'Bolsa de monedas', meta: coinsTxt, desc: '' });
  }
  return entries;
}

export function filterCompendiumEntries(entries, query, cat = 'all') {
  const q = normalizeText(query).trim();
  return entries.filter(e => {
    if (cat !== 'all' && e.cat !== cat) return false;
    if (!q) return true;
    return normalizeText(`${e.title} ${e.tag} ${e.meta} ${e.desc} ${e.owner}`).includes(q);
  });
}

function syncCompendiumScopeOptions(state) {
  const sel = $('#dmCompendiumScope');
  if (!sel) return;
  const pcs = (state.combatants || []).filter(x => x.type !== 'enemy');
  const desiredValues = ['current', 'party', ...pcs.map(p => `char:${p.id}`)];
  const currentValues = [...sel.options].map(o => o.value);
  if (desiredValues.join('|') !== currentValues.join('|')) {
    sel.replaceChildren();
    sel.add(new Option('👤 Turno / vista actual', 'current'));
    sel.add(new Option('👥 Toda la party', 'party'));
    pcs.forEach(p => sel.add(new Option(`— ${p.name}`, `char:${p.id}`)));
  }
  if (!desiredValues.includes(scopeMode)) scopeMode = 'current';
  sel.value = scopeMode;
}

export function renderCompendiumPanel() {
  const list = $('#dmCompendiumList');
  if (!list) return;
  const state = getState();
  syncCompendiumScopeOptions(state);

  let targets;
  if (scopeMode === 'party') {
    targets = (state.combatants || []).filter(x => x.type !== 'enemy');
  } else if (scopeMode.startsWith('char:')) {
    const id = scopeMode.slice(5);
    const found = (state.combatants || []).find(x => x.id === id);
    targets = found ? [found] : [viewed()].filter(Boolean);
  } else {
    targets = [viewed()].filter(Boolean);
  }

  const allEntries = targets.flatMap(buildCharacterCompendiumEntries);
  const filtered = filterCompendiumEntries(allEntries, searchQuery, categoryFilter);

  const countEl = $('#dmCompendiumCount');
  if (countEl) countEl.textContent = `${filtered.length} de ${allEntries.length} elementos`;

  list.replaceChildren();
  if (!filtered.length) {
    const empty = document.createElement('div');
    empty.className = 'compendium-empty';
    empty.textContent = searchQuery
      ? `Sin resultados para «${searchQuery}». Prueba otra palabra o cambia a «Toda la party».`
      : 'Sin elementos en esta categoría.';
    list.append(empty);
    return;
  }

  const limit = showAllEntries ? filtered.length : 60;
  filtered.slice(0, limit).forEach(item => {
    const card = document.createElement('article');
    card.className = `compendium-item cat-${item.cat}`;
    card.innerHTML = `<div class="comp-item-top"><b></b><span class="comp-tag"></span></div><small class="comp-meta"></small><p class="comp-desc"></p>`;
    card.querySelector('b').textContent = scopeMode === 'party' ? `${item.title} · ${item.owner}` : item.title;
    card.querySelector('.comp-tag').textContent = item.tag;
    card.querySelector('.comp-meta').textContent = item.meta;
    const p = card.querySelector('.comp-desc');
    if (item.desc) p.textContent = item.desc;
    else p.hidden = true;
    list.append(card);
  });

  if (!showAllEntries && filtered.length > 60) {
    const moreBtn = document.createElement('button');
    moreBtn.type = 'button';
    moreBtn.className = 'outline-btn compendium-more-btn';
    moreBtn.textContent = `Ver todos los resultados (${filtered.length - 60} más)`;
    moreBtn.addEventListener('click', () => { showAllEntries = true; renderCompendiumPanel(); });
    list.append(moreBtn);
  }
}

export function wireCompendiumEvents() {
  $('#dmCompendiumSearch')?.addEventListener('input', e => {
    searchQuery = e.target.value || '';
    showAllEntries = false;
    renderCompendiumPanel();
  });
  $('#dmCompendiumScope')?.addEventListener('change', e => {
    scopeMode = e.target.value || 'current';
    showAllEntries = false;
    renderCompendiumPanel();
  });
  $$('.comp-cat-btn').forEach(btn => btn.addEventListener('click', () => {
    categoryFilter = btn.dataset.compCat || 'all';
    showAllEntries = false;
    $$('.comp-cat-btn').forEach(b => b.classList.toggle('active', b === btn));
    renderCompendiumPanel();
  }));
}
