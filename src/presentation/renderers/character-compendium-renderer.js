import { signed } from '../../domain/shared/formatters.js';
import { featureDescription } from '../../domain/combat/combatant-features.js';
import { formatWeaponRangeLabel } from '../../domain/combat/attack-rules.js';
import { getSpellMeta } from '../../domain/combat/spell-rules.js';
import { getState, viewed } from '../../application/store/encounter-store.js';
import { $, $$ } from '../shared/dom.js';

let searchQuery = '';
let scopeMode = 'current'; // 'current' | 'party'
let categoryFilter = 'all';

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

export function renderCompendiumPanel() {
  const list = $('#dmCompendiumList');
  if (!list) return;
  const state = getState();
  const targets = scopeMode === 'party'
    ? (state.combatants || []).filter(x => x.type !== 'enemy')
    : [viewed()].filter(Boolean);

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

  filtered.slice(0, 60).forEach(item => {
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
}

export function wireCompendiumEvents() {
  $('#dmCompendiumSearch')?.addEventListener('input', e => {
    searchQuery = e.target.value || '';
    renderCompendiumPanel();
  });
  $('#dmCompendiumScope')?.addEventListener('change', e => {
    scopeMode = e.target.value === 'party' ? 'party' : 'current';
    renderCompendiumPanel();
  });
  $$('.comp-cat-btn').forEach(btn => btn.addEventListener('click', () => {
    categoryFilter = btn.dataset.compCat || 'all';
    $$('.comp-cat-btn').forEach(b => b.classList.toggle('active', b === btn));
    renderCompendiumPanel();
  }));
}
