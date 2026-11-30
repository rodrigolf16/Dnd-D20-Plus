import { byId, getState, uiState, viewed } from '../../application/store/encounter-store.js';
import { getDicePoolSummary } from '../../application/use-cases/dice-pool.js';
import { $, $$ } from '../shared/dom.js';

export function renderPhysicalDicePool() {
  $$('.die-pick').forEach(btn => {
    const sides = Number(btn.dataset.die);
    const count = uiState.dicePool[sides] || 0;
    btn.classList.toggle('active-die', count > 0);
    btn.classList.toggle('has-qty', count > 0);
    const badge = btn.querySelector('.die-badge');
    if (badge) badge.textContent = String(count);
  });

  const info = getDicePoolSummary();
  const hasAny = info.totalDice > 0 || uiState.poolModifier !== 0;
  const formulaEl = $('#poolFormulaDisplay');
  if (formulaEl) formulaEl.textContent = hasAny ? info.formula : '—';
  const countEl = $('#poolTotalDiceCount');
  if (countEl) countEl.textContent = `${info.totalDice} ${info.totalDice === 1 ? 'dado' : 'dados'}`;
  const breakdownEl = $('#poolBreakdownText');
  if (breakdownEl) {
    breakdownEl.textContent = hasAny
      ? info.breakdown
      : 'Seleccioná dados arriba o escribí una fórmula (ej. 2d6+1d4+5).';
  }
  const copyBtn = $('#copyPoolFormulaBtn');
  if (copyBtn) copyBtn.hidden = !hasAny;
  const modEl = $('#modifier');
  if (modEl) modEl.value = (uiState.poolModifier > 0 ? '+' : '') + uiState.poolModifier;

  const targetEl = $('#physicalDiceTargetLabel');
  if (targetEl) {
    const tgt = byId(getState().currentTargetId) || viewed();
    targetEl.textContent = tgt ? `Objetivo: ${tgt.name}` : 'Objetivo: —';
  }

  const resEl = $('#rollResult');
  if (resEl && uiState.lastPhysicalRoll) {
    const b = resEl.querySelector('b');
    const s = resEl.querySelector('small');
    if (b) b.textContent = uiState.lastPhysicalRoll.value;
    if (s) s.textContent = uiState.lastPhysicalRoll.detail;
  }
}
