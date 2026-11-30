import { formatMeters } from '../../domain/shared/formatters.js';
import { fetchNivel20Creature, searchNivel20Bestiary } from '../../infrastructure/extension/nivel20-creature-fetch.js';
import { emitToast } from '../../application/store/encounter-store.js';
import { $ } from '../shared/dom.js';

let pendingCreatureExtra = null;
let currentPage = 1;
let totalPages = 1;
let debounceTimer = null;
let activeQueryToken = 0;

export function resetPendingNivel20Extra() {
  pendingCreatureExtra = null;
  currentPage = 1;
  const inp = $('#enemyNivel20Url');
  if (inp) inp.value = '';
  const cat = $('#enemyNivel20Cat');
  if (cat) cat.value = '';
  const st = $('#enemyNivel20Status');
  if (st) { st.hidden = true; st.textContent = ''; st.classList.remove('is-error'); }
}

export function getPendingNivel20Extra() {
  return pendingCreatureExtra;
}

function setStatus(text, isError = false) {
  const st = $('#enemyNivel20Status');
  if (!st) return;
  st.hidden = !text;
  st.textContent = text;
  st.classList.toggle('is-error', Boolean(isError));
}

function applyCreatureToForm(cr) {
  pendingCreatureExtra = {
    species: cr.species,
    className: cr.className,
    size: cr.size,
    tokenSize: cr.tokenSize,
    darkvision: cr.darkvision,
    stats: cr.stats,
    features: cr.features,
    weapons: cr.weapons
  };

  $('#enemyName').value = cr.name;
  $('#enemyHp').value = `${cr.hp}/${cr.maxHp}`;
  $('#enemyAc').value = String(cr.ac);
  $('#enemySpeed').value = `${formatMeters(cr.speed)} m`;
  $('#enemyInit').value = String(cr.initiative);
  const firstW = cr.weapons?.[0];
  if (firstW) {
    $('#enemyAtk').value = String(firstW.attack ?? 4);
    $('#enemyDmg').value = firstW.damage || '1d6+2';
  }
  if (cr.avatar) $('#enemyImageUrl').value = cr.avatar;

  const opt = $('#combatantDialog details');
  if (opt) opt.open = true;

  const atkTxt = firstW ? ` · ${firstW.name} +${firstW.attack} (${firstW.damage})` : '';
  const dvTxt = cr.darkvision ? ` · Vis. osc. ${formatMeters(cr.darkvision)} m` : '';
  const statsCount = cr.stats ? Object.keys(cr.stats).length : 0;
  const stTxt = statsCount === 6 ? ' · 6 stats' : '';
  setStatus(`✓ ${cr.name}: CA ${cr.ac} · ${cr.maxHp} PG · Vel ${formatMeters(cr.speed)} m${atkTxt}${dvTxt}${stTxt}`);
  emitToast(`✓ ${cr.name} cargado desde Nivel20`);
}

async function selectCreatureUrl(url, label) {
  setStatus(`Cargando stats de ${label || 'criatura'} desde Nivel20…`);
  const res = await fetchNivel20Creature(url);
  if (!res.ok || !res.creature) {
    setStatus(res.error || 'No se pudo leer esa criatura de Nivel20.', true);
    emitToast(res.error || 'Error al importar desde Nivel20');
    return;
  }
  applyCreatureToForm(res.creature);
}

function renderBestiaryList(items, page, pages) {
  const root = $('#enemyBestiaryResults');
  const pager = $('#enemyBestiaryPager');
  if (!root) return;
  root.replaceChildren();
  currentPage = page;
  totalPages = pages;

  if (!items.length) {
    const empty = document.createElement('div');
    empty.className = 'n20-bestiary-empty';
    empty.textContent = 'Sin criaturas con ese filtro.';
    root.append(empty);
    if (pager) pager.hidden = true;
    return;
  }

  items.forEach(item => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'n20-bestiary-item';
    btn.innerHTML = '<span class="n20-cr"></span><b class="n20-name"></b><small class="n20-type"></small>';
    btn.querySelector('.n20-cr').textContent = item.cr ? `VD ${item.cr}` : '—';
    btn.querySelector('.n20-name').textContent = item.name;
    btn.querySelector('.n20-type').textContent = item.type || '';
    btn.addEventListener('click', () => {
      root.querySelectorAll('.n20-bestiary-item.selected').forEach(el => el.classList.remove('selected'));
      btn.classList.add('selected');
      selectCreatureUrl(item.url, item.name);
    });
    root.append(btn);
  });

  if (pager) {
    pager.hidden = pages <= 1;
    $('#enemyBestiaryPage').textContent = `Pág. ${page} / ${pages}`;
    $('#enemyBestiaryPrev').disabled = page <= 1;
    $('#enemyBestiaryNext').disabled = page >= pages;
  }
}

export async function loadBestiaryPage(page = 1) {
  const root = $('#enemyBestiaryResults');
  const q = $('#enemyNivel20Url')?.value.trim() || '';
  const category = $('#enemyNivel20Cat')?.value || '';
  if (/^https?:\/\/.*nivel20\.com\/games\/dnd-(?:2024|5)\/creatures\/[^/?#]+/i.test(q)) {
    await selectCreatureUrl(q, q.split('/').pop());
    return;
  }

  const token = ++activeQueryToken;
  if (root) {
    root.replaceChildren();
    const loading = document.createElement('div');
    loading.className = 'n20-bestiary-empty';
    loading.textContent = 'Cargando bestiario de Nivel20…';
    root.append(loading);
  }

  const res = await searchNivel20Bestiary({ q, category, page });
  if (token !== activeQueryToken) return;
  if (!res.ok) {
    if (root) {
      root.replaceChildren();
      const err = document.createElement('div');
      err.className = 'n20-bestiary-empty is-error';
      err.textContent = res.error || 'No se pudo cargar el bestiario.';
      root.append(err);
    }
    return;
  }
  renderBestiaryList(res.items, res.page, res.totalPages);
}

export function wireEnemyNivel20Import() {
  const btn = $('#importEnemyNivel20Btn');
  const inp = $('#enemyNivel20Url');
  const cat = $('#enemyNivel20Cat');
  if (!btn || !inp) return;

  btn.addEventListener('click', () => loadBestiaryPage(1));
  cat?.addEventListener('change', () => loadBestiaryPage(1));
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); loadBestiaryPage(1); }
  });
  inp.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => loadBestiaryPage(1), 320);
  });
  $('#enemyBestiaryPrev')?.addEventListener('click', () => { if (currentPage > 1) loadBestiaryPage(currentPage - 1); });
  $('#enemyBestiaryNext')?.addEventListener('click', () => { if (currentPage < totalPages) loadBestiaryPage(currentPage + 1); });
}
