import { normalizeText } from '../../domain/shared/formatters.js';
import { hasWeaponMasteryAccess } from '../../domain/combat/combatant-features.js';
import {
  getAvailableMasteriesForCharacter,
  getAvailableSpellsForCharacter,
  getMaxWeaponMasteries,
  getPreparedSpellLimit
} from '../../domain/combat/session-loadout.js';
import { byId, viewed } from '../../application/store/encounter-store.js';
import { updateCharacterSessionLoadout } from '../../application/use-cases/session-loadout-actions.js';
import { $, closeDialog, openDialog } from '../shared/dom.js';

const prep = {
  charId: '',
  tab: 'spells',
  levelFilter: 'all',
  selectedMasteries: new Set(),
  selectedSpells: new Set(),
  availMasteries: [],
  availSpells: []
};

function renderPrepTabs() {
  const showSpells = prep.availSpells.length > 0;
  const showMast = prep.availMasteries.length > 0;
  $('#dmPrepTabSpells').hidden = !showSpells;
  $('#dmPrepTabMasteries').hidden = !showMast;
  if (prep.tab === 'spells' && !showSpells && showMast) prep.tab = 'masteries';
  if (prep.tab === 'masteries' && !showMast && showSpells) prep.tab = 'spells';

  const isSp = prep.tab === 'spells';
  $('#dmPrepTabSpells').classList.toggle('active', isSp);
  $('#dmPrepTabSpells').setAttribute('aria-selected', String(isSp));
  $('#dmPrepTabMasteries').classList.toggle('active', !isSp);
  $('#dmPrepTabMasteries').setAttribute('aria-selected', String(!isSp));
  $('#dmPrepSpellsPane').hidden = !isSp;
  $('#dmPrepMasteriesPane').hidden = isSp;
}

function renderSpellLevelChips() {
  const bar = $('#dmPrepSpellLevels');
  bar.replaceChildren();
  const levels = [...new Set(prep.availSpells.map(s => s.level))].sort((a, b) => a - b);
  const defs = [{ key: 'all', label: 'Todos' }, ...levels.map(l => ({ key: String(l), label: l === 0 ? 'Trucos' : `Nv. ${l}` }))];
  defs.forEach(d => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `prep-lvl-chip${prep.levelFilter === d.key ? ' active' : ''}`;
    b.textContent = d.label;
    b.addEventListener('click', () => { prep.levelFilter = d.key; renderSpellList(); });
    bar.append(b);
  });
}

function renderSpellList() {
  const c = byId(prep.charId);
  if (!c) return;
  renderSpellLevelChips();
  const q = normalizeText($('#dmPrepSpellSearch')?.value || '');
  const limit = getPreparedSpellLimit(c);
  const counted = prep.availSpells.filter(s => !s.isCantrip && !s.alwaysPrepared && prep.selectedSpells.has(s.key)).length;
  const counterEl = $('#dmPrepSpellCount');
  counterEl.textContent = `Preparados: ${counted} / ${limit}`;
  counterEl.classList.toggle('is-over', counted > limit);

  const list = $('#dmPrepSpellsList');
  list.replaceChildren();
  const filtered = prep.availSpells.filter(s => {
    if (prep.levelFilter !== 'all' && String(s.level) !== prep.levelFilter) return false;
    return !q || normalizeText(s.name).includes(q) || normalizeText(s.desc).includes(q);
  });
  if (!filtered.length) {
    list.innerHTML = '<p class="prep-empty">Sin conjuros con ese filtro.</p>';
    return;
  }
  filtered.forEach(s => {
    const checked = s.alwaysPrepared || prep.selectedSpells.has(s.key);
    const row = document.createElement('label');
    row.className = `prep-row${checked ? ' is-checked' : ''}`;
    const tags = [s.isCantrip ? 'Truco' : `Nv.${s.level}`];
    if (s.alwaysPrepared) tags.push('Siempre');
    else if (s.fromSheet) tags.push('Ficha');
    if (s.concentration) tags.push('◎');
    row.innerHTML = `<input type="checkbox"${checked ? ' checked' : ''}${s.alwaysPrepared ? ' disabled' : ''}><div class="prep-row-body"><div class="prep-row-top"><b></b><span class="prep-tag"></span></div><small></small></div>`;
    row.querySelector('b').textContent = s.name;
    row.querySelector('.prep-tag').textContent = tags.join(' · ');
    row.querySelector('small').textContent = s.desc || 'Conjuro disponible de clase.';
    row.querySelector('input').addEventListener('change', e => {
      if (e.target.checked) prep.selectedSpells.add(s.key);
      else prep.selectedSpells.delete(s.key);
      renderSpellList();
    });
    list.append(row);
  });
}

function renderMasteriesList() {
  const c = byId(prep.charId);
  if (!c) return;
  const maxM = getMaxWeaponMasteries(c);
  const count = prep.selectedMasteries.size;
  const counterEl = $('#dmPrepMasteryCount');
  counterEl.textContent = `Activas: ${count} / ${maxM}`;
  counterEl.classList.toggle('is-over', maxM > 0 && count > maxM);

  const list = $('#dmPrepMasteriesList');
  list.replaceChildren();
  if (!prep.availMasteries.length) {
    list.innerHTML = '<p class="prep-empty">Este personaje no tiene maestrías de arma disponibles.</p>';
    return;
  }
  prep.availMasteries.forEach(m => {
    const key = normalizeText(m.name);
    const checked = prep.selectedMasteries.has(key);
    const row = document.createElement('label');
    row.className = `prep-row${checked ? ' is-checked' : ''}`;
    row.innerHTML = `<input type="checkbox"${checked ? ' checked' : ''}><div class="prep-row-body"><div class="prep-row-top"><b></b><span class="prep-tag"></span></div><small></small></div>`;
    row.querySelector('b').textContent = `★ ${m.name}`;
    row.querySelector('.prep-tag').textContent = m.weapons.length ? m.weapons.join(', ') : (m.fromSheet ? 'En ficha' : 'PHB 2024');
    row.querySelector('small').textContent = m.desc;
    row.querySelector('input').addEventListener('change', e => {
      if (e.target.checked) prep.selectedMasteries.add(key);
      else prep.selectedMasteries.delete(key);
      renderMasteriesList();
    });
    list.append(row);
  });
}

export function openDmSessionPrep(target = null, initialTab = 'spells') {
  const c = target || viewed();
  if (!c) return;
  prep.charId = c.id;
  prep.levelFilter = 'all';
  prep.availSpells = getAvailableSpellsForCharacter(c);
  prep.availMasteries = hasWeaponMasteryAccess(c) || (c.masteries || []).length ? getAvailableMasteriesForCharacter(c) : [];
  prep.selectedSpells = new Set((c.spells?.names || []).map(normalizeText));
  prep.availSpells.filter(s => s.alwaysPrepared).forEach(s => prep.selectedSpells.add(s.key));
  prep.selectedMasteries = new Set((c.masteries || []).map(normalizeText));
  prep.tab = initialTab;

  $('#dmPrepTitle').textContent = `${c.name} · Sesión`;
  $('#dmPrepSub').textContent = c.className || 'Personaje';
  if ($('#dmPrepSpellSearch')) $('#dmPrepSpellSearch').value = '';
  renderPrepTabs();
  if (prep.availSpells.length) renderSpellList();
  if (prep.availMasteries.length) renderMasteriesList();
  openDialog($('#dmSessionPrepDialog'));
}

export function initDmSessionPrep() {
  $('#openSessionPrepFromSheetBtn')?.addEventListener('click', () => {
    closeDialog($('#sheetDialog'));
    openDmSessionPrep(viewed());
  });
  $('#dmPrepTabSpells')?.addEventListener('click', () => { prep.tab = 'spells'; renderPrepTabs(); renderSpellList(); });
  $('#dmPrepTabMasteries')?.addEventListener('click', () => { prep.tab = 'masteries'; renderPrepTabs(); renderMasteriesList(); });
  $('#dmPrepSpellSearch')?.addEventListener('input', renderSpellList);
  $('#saveDmSessionPrepBtn')?.addEventListener('click', () => {
    const c = byId(prep.charId);
    if (!c) return;
    const patch = {};
    if (prep.availMasteries.length) {
      patch.masteries = prep.availMasteries.filter(m => prep.selectedMasteries.has(normalizeText(m.name))).map(m => m.name);
    }
    if (prep.availSpells.length) {
      patch.spellNames = prep.availSpells.filter(s => s.alwaysPrepared || prep.selectedSpells.has(s.key)).map(s => s.name);
    }
    updateCharacterSessionLoadout(c, patch, 'DM');
    closeDialog($('#dmSessionPrepDialog'));
  });
}
