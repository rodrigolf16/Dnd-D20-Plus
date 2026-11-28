import { ABILITY_KEYS } from '../../data/rules/features.js';
import { CONDITION_NAMES, CONDITIONS_2024 } from '../../data/rules/conditions.js';
import { formatMeters, hpClass, signed } from '../../domain/shared/formatters.js';
import { getPerception } from '../../domain/combat/combatant-stats.js';
import { getEffectiveAc, getEffectiveSpeed } from '../../domain/combat/condition-rules.js';
import { activeTurnCombatant, getState, isViewingActiveTurn, saveState, uiState, viewed } from '../../application/store/encounter-store.js';
import { adjustHp, grantTempHp, rollDeathSave, setExhaustion, toggleCondition, toggleHeroicInspiration } from '../../application/use-cases/hp-actions.js';
import { advanceToTurn, inspectCombatant } from '../../application/use-cases/turn-flow.js';
import { openCharacterSheetDialog } from '../renderers/sheet-init-renderer.js';
import { buildCharacterCompendiumEntries, filterCompendiumEntries } from '../renderers/character-compendium-renderer.js';
import { $ } from '../shared/dom.js';

export function syncMapSideTabs() {
  const isSummary = uiState.mapCombat.sideTab !== 'mapTools';
  $('#mapSideTabSummary')?.classList.toggle('active', isSummary);
  $('#mapSideTabTools')?.classList.toggle('active', !isSummary);
  if ($('#mapCharSummaryDock')) $('#mapCharSummaryDock').hidden = !isSummary;
  if ($('#mapToolsSidePane')) $('#mapToolsSidePane').hidden = isSummary;
}

export function renderMapSummaryDock() {
  syncMapSideTabs();
  const root = $('#mapCharSummaryDock');
  if (!root) return;
  const state = getState();
  const c = viewed();
  if (!c) { root.replaceChildren(); return; }

  root.replaceChildren();
  const card = document.createElement('div');
  card.className = 'side-card';

  const top = document.createElement('div');
  top.className = 'side-card-head';
  top.innerHTML = '<div><span class="section-kicker"></span><h3></h3><small class="sum-sub"></small></div>';
  top.querySelector('.section-kicker').textContent = isViewingActiveTurn() ? '✦ TURNO ACTIVO' : `INSPECCIONANDO (turno: ${activeTurnCombatant()?.name || ''})`;
  top.querySelector('h3').textContent = c.name;
  top.querySelector('.sum-sub').textContent = `${c.className || (c.type === 'enemy' ? 'Adversario' : 'PJ')}${c.species ? ` · ${c.species}` : ''}${c.largeFormActive ? ' · Grande 2×2' : ''}`;
  card.append(top);

  if (!isViewingActiveTurn()) {
    const navRow = document.createElement('div');
    navRow.className = 'summary-hp-controls';
    const backBtn = document.createElement('button');
    backBtn.type = 'button'; backBtn.textContent = '↩ Volver al activo';
    backBtn.addEventListener('click', () => inspectCombatant(state.activeTurnId));
    const passBtn = document.createElement('button');
    passBtn.type = 'button'; passBtn.textContent = '▶ Pasar turno aquí';
    passBtn.addEventListener('click', () => advanceToTurn(c.id));
    navRow.append(backBtn, passBtn);
    card.append(navRow);
  }

  const pct = c.maxHp > 0 ? Math.max(0, Math.min(100, (c.hp / c.maxHp) * 100)) : 0;
  const vitals = document.createElement('div');
  vitals.className = 'sum-vitals';
  vitals.innerHTML = `<div class="sum-vitals-row"><b>PG ${c.hp}/${c.maxHp}${c.tempHp ? ` <span class="sum-temp">+${c.tempHp}T</span>` : ''}</b><span>CA <b>${getEffectiveAc(c)}</b> · ${formatMeters(getEffectiveSpeed(c, state.round))} m</span></div><div class="hp-bar"><i style="width:${pct}%" class="${hpClass(c.hp, c.maxHp)}"></i></div>`;
  card.append(vitals);

  const hpBtns = document.createElement('div');
  hpBtns.className = 'summary-hp-controls';
  [[-5, '-5'], [-1, '-1'], [1, '+1'], [5, '+5']].forEach(([d, lbl]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = lbl;
    b.addEventListener('click', () => adjustHp(c, d, 'Ajuste rápido en mapa'));
    hpBtns.append(b);
  });
  const tmpBtn = document.createElement('button');
  tmpBtn.type = 'button'; tmpBtn.textContent = '+Temp';
  tmpBtn.addEventListener('click', () => {
    const val = prompt(`PG temporales para ${c.name} (actual: ${c.tempHp || 0}):`, '10');
    if (val !== null && Number.isFinite(Number(val))) grantTempHp(c, Number(val), 'Mapa DM');
  });
  const inspBtn = document.createElement('button');
  inspBtn.type = 'button'; inspBtn.textContent = c.heroicInspiration ? '★ Insp.' : '☆ Insp.';
  inspBtn.classList.toggle('insp-on', !!c.heroicInspiration);
  inspBtn.addEventListener('click', () => toggleHeroicInspiration(c));
  const exhMinus = document.createElement('button');
  exhMinus.type = 'button'; exhMinus.textContent = `Cans.${c.exhaustion || 0} -`;
  exhMinus.addEventListener('click', () => setExhaustion(c, (c.exhaustion || 0) - 1));
  const exhPlus = document.createElement('button');
  exhPlus.type = 'button'; exhPlus.textContent = '+';
  exhPlus.addEventListener('click', () => setExhaustion(c, (c.exhaustion || 0) + 1));
  hpBtns.append(tmpBtn, inspBtn, exhMinus, exhPlus);
  card.append(hpBtns);

  if (c.type !== 'enemy' && c.hp <= 0) {
    const ds = c.deathSaves || { successes: 0, failures: 0, stable: false };
    const dsBox = document.createElement('div');
    dsBox.className = 'death-save-box';
    dsBox.innerHTML = `<div class="ds-title">☠ SALVACIONES DE MUERTE (p. 29)</div><div class="ds-track">Éxitos: ${'●'.repeat(ds.successes)}${'○'.repeat(3 - ds.successes)} · Fallos: ${'✕'.repeat(ds.failures)}${'○'.repeat(3 - ds.failures)}${ds.stable ? ' · ESTABLE' : ''}</div>`;
    const row = document.createElement('div');
    row.className = 'summary-hp-controls';
    const inp = document.createElement('input');
    inp.type = 'number'; inp.min = '1'; inp.max = '20'; inp.placeholder = 'd20'; inp.className = 'ds-input';
    const btn = document.createElement('button');
    btn.type = 'button'; btn.textContent = 'Anotar salvación';
    btn.addEventListener('click', () => { const v = Number(inp.value); if (v >= 1 && v <= 20) rollDeathSave(c, v); });
    row.append(inp, btn);
    dsBox.append(row);
    card.append(dsBox);
  }

  const condWrap = document.createElement('div');
  condWrap.className = 'sum-cond-wrap';
  if (c.concentration) { const p = document.createElement('span'); p.className = 'tac-badge warn'; p.textContent = `◎ Conc: ${c.concentration.spell}`; condWrap.append(p); }
  if (c.raging) { const p = document.createElement('span'); p.className = 'tac-badge disadv'; p.textContent = '🔥 Furia'; condWrap.append(p); }
  (c.conditions || []).forEach(cond => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tac-badge'; b.textContent = `${cond} ×`;
    b.title = CONDITIONS_2024[cond]?.short || 'Clic para quitar estado';
    b.addEventListener('click', () => toggleCondition(c, cond));
    condWrap.append(b);
  });
  const condSel = document.createElement('select');
  condSel.className = 'sum-cond-select';
  condSel.innerHTML = '<option value="">+ Estado 2024…</option>' + CONDITION_NAMES.map(n => `<option value="${n}">${CONDITIONS_2024[n].icon} ${n}</option>`).join('');
  condSel.addEventListener('change', e => { if (e.target.value) toggleCondition(c, e.target.value); e.target.value = ''; });
  condWrap.append(condSel);
  card.append(condWrap);

  const grid = document.createElement('div');
  grid.className = 'summary-stats-grid';
  ABILITY_KEYS.forEach(k => {
    const cell = document.createElement('div');
    cell.className = 'summary-stat-cell';
    const save = c.saves?.[k];
    cell.innerHTML = '<small></small><b></b><span></span>';
    cell.querySelector('small').textContent = k.toUpperCase();
    cell.querySelector('b').textContent = c.stats?.[k] || '10 (0)';
    cell.querySelector('span').textContent = save != null ? `Salv ${signed(save)}` : '';
    grid.append(cell);
  });
  card.append(grid);

  const metaLine = document.createElement('div');
  metaLine.className = 'sum-meta-line';
  metaLine.textContent = `Perc. Pasiva ${10 + (getPerception(c) || 0)} · Init ${signed(c.initiative || 0)}${c.spells?.saveDc ? ` · CD Conj. ${c.spells.saveDc} · Atq ${signed(c.spells.attack || 0)}` : ''}`;
  card.append(metaLine);

  if ((c.limitedUses || []).length) {
    const usesBox = document.createElement('div');
    usesBox.className = 'sum-uses-box';
    c.limitedUses.slice(0, 6).forEach(u => {
      const r = document.createElement('div');
      r.className = 'sum-use-row';
      r.innerHTML = '<span></span><div><button type="button">-</button> <b></b> <button type="button">+</button></div>';
      r.querySelector('span').textContent = u.name;
      r.querySelector('b').textContent = `${u.remaining}/${u.max}`;
      const [mBtn, pBtn] = r.querySelectorAll('button');
      mBtn.addEventListener('click', () => { u.remaining = Math.max(0, u.remaining - 1); saveState('all'); });
      pBtn.addEventListener('click', () => { u.remaining = Math.min(u.max, u.remaining + 1); saveState('all'); });
      usesBox.append(r);
    });
    card.append(usesBox);
  }

  const searchWrap = document.createElement('div');
  searchWrap.className = 'sum-quick-search-wrap';
  const sInp = document.createElement('input');
  sInp.type = 'search'; sInp.className = 'sum-quick-search';
  sInp.placeholder = '🔍 Buscar conjuro, rasgo, dote, arma…';
  const sRes = document.createElement('div');
  sRes.className = 'sum-quick-results';
  const entries = buildCharacterCompendiumEntries(c);
  sInp.addEventListener('input', () => {
    const q = sInp.value.trim();
    sRes.replaceChildren();
    if (!q) return;
    const hits = filterCompendiumEntries(entries, q, 'all').slice(0, 8);
    if (!hits.length) {
      const em = document.createElement('small');
      em.className = 'muted'; em.textContent = 'Sin coincidencias.';
      sRes.append(em); return;
    }
    hits.forEach(h => {
      const row = document.createElement('div');
      row.className = 'sum-quick-hit';
      row.innerHTML = '<b></b><small></small>';
      row.querySelector('b').textContent = `${h.title} · ${h.tag}`;
      row.querySelector('small').textContent = h.desc || h.meta;
      sRes.append(row);
    });
  });
  searchWrap.append(sInp, sRes);
  card.append(searchWrap);

  const sheetBtn = document.createElement('button');
  sheetBtn.type = 'button'; sheetBtn.className = 'primary-btn sum-sheet-btn';
  sheetBtn.textContent = '📋 Ver ficha completa';
  sheetBtn.addEventListener('click', () => openCharacterSheetDialog());
  card.append(sheetBtn);
  root.append(card);
}
