import { $ } from '../shared/dom.js';
import { pwaState } from './pwa-state.js';

const TURN_FILTER_DEFS = [
  { key: 'all', label: 'Todas' },
  { key: 'action', label: '⚔ Acción' },
  { key: 'bonus', label: '⚡ Adicional' },
  { key: 'spell', label: '✧ Conjuros' },
  { key: 'reaction', label: '🛡 Reacción' },
  { key: 'move', label: '⌁ Mov.' }
];

export function renderTurnTypeFilters(res, catalog, isWaiting, onSelectFilter) {
  const bar = $('#turnTypeFilters');
  if (!bar) return pwaState.turnFilter || 'all';

  const cur = pwaState.turnFilter || 'all';
  const availMap = {
    all: true,
    action: res.action || (res.attackSequenceOpen && res.attacksRemaining > 0),
    bonus: res.bonus,
    spell: (catalog.spells || []).some(s => s.available),
    reaction: res.reaction,
    move: (Number(res.movementMeters) || 0) > 0
  };
  const hasSpells = (catalog.spells || []).length > 0;

  bar.replaceChildren();
  TURN_FILTER_DEFS.forEach(def => {
    if (def.key === 'spell' && !hasSpells) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    const isAvail = availMap[def.key];
    btn.className = `turn-filter-chip${cur === def.key ? ' active' : ''}${def.key !== 'all' && !isAvail && !isWaiting ? ' is-spent' : ''}`;
    btn.dataset.turnFilter = def.key;
    btn.setAttribute('aria-pressed', cur === def.key ? 'true' : 'false');
    const dot = def.key === 'all' ? '' : (isWaiting ? '' : (isAvail ? ' ●' : ' ✓'));
    btn.textContent = `${def.label}${dot}`;
    btn.addEventListener('click', () => {
      pwaState.turnFilter = def.key;
      onSelectFilter();
    });
    bar.append(btn);
  });

  return cur;
}

export function isSectionAllowedByFilter(sectionKey, filter) {
  if (!filter || filter === 'all') return true;
  if (filter === 'action') return sectionKey === 'weapons' || sectionKey === 'standard';
  if (filter === 'bonus') return sectionKey === 'bonus';
  if (filter === 'spell') return sectionKey === 'spells';
  if (filter === 'reaction') return sectionKey === 'reactions';
  if (filter === 'move') return sectionKey === 'move';
  return true;
}
