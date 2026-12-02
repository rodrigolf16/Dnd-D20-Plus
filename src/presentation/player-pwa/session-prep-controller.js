import { normalizeText } from '../../domain/shared/formatters.js';
import { hasWeaponMasteryAccess } from '../../domain/combat/combatant-features.js';
import {
  applySessionLoadout,
  getAvailableMasteriesForCharacter,
  getAvailableSpellsForCharacter,
  getMaxWeaponMasteries,
  getPreparedSpellLimit
} from '../../domain/combat/session-loadout.js';
import { $, closeDialog, openDialog, showToast } from '../shared/dom.js';
import { getLocalTracker, getSelectedCharacter, isLiveConnected, persistLocalTrackers } from './pwa-state.js';

const mobPrep = {
  tab: 'spells',
  levelFilter: 'all',
  selectedMasteries: new Set(),
  selectedSpells: new Set(),
  availMasteries: [],
  availSpells: []
};

function renderMobPrepTabs() {
  const showSp = mobPrep.availSpells.length > 0;
  const showMa = mobPrep.availMasteries.length > 0;
  $('#mobPrepTabSpells').hidden = !showSp;
  $('#mobPrepTabMasteries').hidden = !showMa;
  if (mobPrep.tab === 'spells' && !showSp && showMa) mobPrep.tab = 'masteries';
  if (mobPrep.tab === 'masteries' && !showMa && showSp) mobPrep.tab = 'spells';

  const isSp = mobPrep.tab === 'spells';
  $('#mobPrepTabSpells').classList.toggle('active', isSp);
  $('#mobPrepTabSpells').setAttribute('aria-selected', String(isSp));
  $('#mobPrepTabMasteries').classList.toggle('active', !isSp);
  $('#mobPrepTabMasteries').setAttribute('aria-selected', String(!isSp));
  $('#mobPrepSpellsPane').hidden = !isSp;
  $('#mobPrepMasteriesPane').hidden = isSp;
}

function renderMobSpellLevels() {
  const bar = $('#mobPrepSpellLevels');
  bar.replaceChildren();
  const levels = [...new Set(mobPrep.availSpells.map(s => s.level))].sort((a, b) => a - b);
  [{ key: 'all', label: 'Todos' }, ...levels.map(l => ({ key: String(l), label: l === 0 ? 'Trucos' : `Nv. ${l}` }))].forEach(d => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `mob-prep-lvl-chip${mobPrep.levelFilter === d.key ? ' active' : ''}`;
    b.textContent = d.label;
    b.addEventListener('click', () => { mobPrep.levelFilter = d.key; renderMobSpellsList(); });
    bar.append(b);
  });
}

function renderMobSpellsList() {
  const c = getSelectedCharacter();
  if (!c) return;
  renderMobSpellLevels();
  const q = normalizeText($('#mobPrepSpellSearch')?.value || '');
  const limit = getPreparedSpellLimit(c);
  const counted = mobPrep.availSpells.filter(s => !s.isCantrip && !s.alwaysPrepared && mobPrep.selectedSpells.has(s.key)).length;
  const counterEl = $('#mobPrepSpellCount');
  counterEl.textContent = `Preparados: ${counted} / ${limit}`;
  counterEl.classList.toggle('is-over', counted > limit);

  const list = $('#mobPrepSpellsList');
  list.replaceChildren();
  const filtered = mobPrep.availSpells.filter(s => {
    if (mobPrep.levelFilter !== 'all' && String(s.level) !== mobPrep.levelFilter) return false;
    return !q || normalizeText(s.name).includes(q) || normalizeText(s.desc).includes(q);
  });
  if (!filtered.length) {
    list.innerHTML = '<p class="mob-prep-empty">Sin conjuros en este filtro.</p>';
    return;
  }
  filtered.forEach(s => {
    const checked = s.alwaysPrepared || mobPrep.selectedSpells.has(s.key);
    const row = document.createElement('label');
    row.className = `mob-prep-row${checked ? ' is-checked' : ''}`;
    const tags = [s.isCantrip ? 'Truco' : `Nv.${s.level}`];
    if (s.alwaysPrepared) tags.push('Siempre');
    else if (s.fromSheet) tags.push('Ficha');
    if (s.concentration) tags.push('◎');
    row.innerHTML = `<input type="checkbox"${checked ? ' checked' : ''}${s.alwaysPrepared ? ' disabled' : ''}><div class="mob-prep-row-body"><div class="mob-prep-row-top"><b></b><span class="mob-prep-tag"></span></div><small></small></div>`;
    row.querySelector('b').textContent = s.name;
    row.querySelector('.mob-prep-tag').textContent = tags.join(' · ');
    row.querySelector('small').textContent = s.desc || 'Conjuro de clase.';
    row.querySelector('input').addEventListener('change', e => {
      if (e.target.checked) mobPrep.selectedSpells.add(s.key);
      else mobPrep.selectedSpells.delete(s.key);
      renderMobSpellsList();
    });
    list.append(row);
  });
}

function renderMobMasteriesList() {
  const c = getSelectedCharacter();
  if (!c) return;
  const maxM = getMaxWeaponMasteries(c);
  const count = mobPrep.selectedMasteries.size;
  const counterEl = $('#mobPrepMasteryCount');
  counterEl.textContent = `Activas: ${count} / ${maxM}`;
  counterEl.classList.toggle('is-over', maxM > 0 && count > maxM);

  const list = $('#mobPrepMasteriesList');
  list.replaceChildren();
  if (!mobPrep.availMasteries.length) {
    list.innerHTML = '<p class="mob-prep-empty">Este personaje no usa maestrías con armas.</p>';
    return;
  }
  mobPrep.availMasteries.forEach(m => {
    const key = normalizeText(m.name);
    const checked = mobPrep.selectedMasteries.has(key);
    const row = document.createElement('label');
    row.className = `mob-prep-row${checked ? ' is-checked' : ''}`;
    row.innerHTML = `<input type="checkbox"${checked ? ' checked' : ''}><div class="mob-prep-row-body"><div class="mob-prep-row-top"><b></b><span class="mob-prep-tag"></span></div><small></small></div>`;
    row.querySelector('b').textContent = `★ ${m.name}`;
    row.querySelector('.mob-prep-tag').textContent = m.weapons.length ? m.weapons.join(', ') : (m.fromSheet ? 'En ficha' : 'PHB 2024');
    row.querySelector('small').textContent = m.desc;
    row.querySelector('input').addEventListener('change', e => {
      if (e.target.checked) mobPrep.selectedMasteries.add(key);
      else mobPrep.selectedMasteries.delete(key);
      renderMobMasteriesList();
    });
    list.append(row);
  });
}

export function openMobileSessionPrep(initialTab = 'spells') {
  const c = getSelectedCharacter();
  if (!c) return;
  mobPrep.levelFilter = 'all';
  mobPrep.availSpells = getAvailableSpellsForCharacter(c);
  mobPrep.availMasteries = hasWeaponMasteryAccess(c) || (c.masteries || []).length ? getAvailableMasteriesForCharacter(c) : [];
  if (!mobPrep.availSpells.length && !mobPrep.availMasteries.length) {
    showToast('Este personaje no tiene conjuros ni maestrías configurables', '#playerToast', 2400);
    return;
  }
  mobPrep.selectedSpells = new Set((c.spells?.names || []).map(normalizeText));
  mobPrep.availSpells.filter(s => s.alwaysPrepared).forEach(s => mobPrep.selectedSpells.add(s.key));
  mobPrep.selectedMasteries = new Set((c.masteries || []).map(normalizeText));
  mobPrep.tab = initialTab;

  $('#mobPrepTitle').textContent = `${c.name} · Sesión`;
  $('#mobPrepSub').textContent = c.className || 'Personaje';
  if ($('#mobPrepSpellSearch')) $('#mobPrepSpellSearch').value = '';
  renderMobPrepTabs();
  if (mobPrep.availSpells.length) renderMobSpellsList();
  if (mobPrep.availMasteries.length) renderMobMasteriesList();
  openDialog($('#sessionPrepDialog'));
}

export function wireMobileSessionPrep({ liveClient, onRenderApp }) {
  const dlg = $('#sessionPrepDialog');
  $('#openMobPrepSpellsBtn')?.addEventListener('click', () => openMobileSessionPrep('spells'));
  $('#openMobPrepMasteriesBtn')?.addEventListener('click', () => openMobileSessionPrep('masteries'));
  $('#closeMobPrepBtn')?.addEventListener('click', () => closeDialog(dlg));
  $('#cancelMobPrepBtn')?.addEventListener('click', () => closeDialog(dlg));
  $('#mobPrepTabSpells')?.addEventListener('click', () => { mobPrep.tab = 'spells'; renderMobPrepTabs(); renderMobSpellsList(); });
  $('#mobPrepTabMasteries')?.addEventListener('click', () => { mobPrep.tab = 'masteries'; renderMobPrepTabs(); renderMobMasteriesList(); });
  $('#mobPrepSpellSearch')?.addEventListener('input', renderMobSpellsList);

  $('#saveMobSessionPrepBtn')?.addEventListener('click', () => {
    const c = getSelectedCharacter();
    if (!c) return;
    const patch = {};
    if (mobPrep.availMasteries.length) {
      patch.masteries = mobPrep.availMasteries.filter(m => mobPrep.selectedMasteries.has(normalizeText(m.name))).map(m => m.name);
    }
    if (mobPrep.availSpells.length) {
      patch.spellNames = mobPrep.availSpells.filter(s => s.alwaysPrepared || mobPrep.selectedSpells.has(s.key)).map(s => s.name);
    }
    if (isLiveConnected()) {
      applySessionLoadout(c, patch);
      liveClient.sendLoadoutUpdate(c.id, patch);
      showToast('✓ Maestrías y conjuros sincronizados con la mesa', '#playerToast', 2500);
    } else {
      const loc = getLocalTracker(c);
      if (patch.masteries) loc.sessionMasteries = patch.masteries;
      if (patch.spellNames) loc.sessionSpells = patch.spellNames;
      persistLocalTrackers();
      showToast('✓ Guardado para esta sesión en tu celular', '#playerToast', 2400);
    }
    closeDialog(dlg);
    onRenderApp();
  });
}
