import { emitToast } from '../../application/store/encounter-store.js';
import { addCustomAction, addLimitedUseCounter } from '../../application/use-cases/class-actions.js';
import { $ } from '../shared/dom.js';

export function wireInlineCombatForms() {
  const actForm = $('#customActionInlineForm');
  const saveAct = () => {
    const name = $('#customActionName').value.trim();
    if (!name) { emitToast('Escribí un nombre'); return; }
    addCustomAction({
      name,
      kind: $('#customActionKind').value,
      dice: $('#customActionDice').value.trim(),
      description: $('#customActionDesc').value.trim()
    });
    if (actForm) actForm.hidden = true;
  };

  $('#customAction')?.addEventListener('click', () => {
    $('.enc-tab-btn[data-action-tab="class"]')?.click();
    if (!actForm) return;
    if (!actForm.hidden) { actForm.hidden = true; return; }
    $('#customActionName').value = '';
    $('#customActionKind').value = 'action';
    $('#customActionDice').value = '';
    $('#customActionDesc').value = '';
    actForm.hidden = false;
    requestAnimationFrame(() => $('#customActionName')?.focus({ preventScroll: true }));
  });
  $('#cancelCustomActionBtn')?.addEventListener('click', () => { if (actForm) actForm.hidden = true; });
  $('#saveCustomAction')?.addEventListener('click', saveAct);
  actForm?.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); e.stopPropagation(); saveAct(); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); actForm.hidden = true; }
  });

  const usesForm = $('#usesInlineForm');
  const saveUse = () => {
    const name = $('#useName').value.trim();
    if (!name) { emitToast('Escribí el nombre'); return; }
    addLimitedUseCounter({
      name,
      max: Math.max(1, parseInt($('#useMax').value, 10) || 1),
      reset: $('#useReset').value
    });
    if (usesForm) usesForm.hidden = true;
  };

  $('#addUseCounter')?.addEventListener('click', () => {
    if (!usesForm) return;
    if (!usesForm.hidden) { usesForm.hidden = true; return; }
    $('#useName').value = '';
    $('#useMax').value = '3';
    $('#useReset').value = 'long';
    usesForm.hidden = false;
    requestAnimationFrame(() => $('#useName')?.focus({ preventScroll: true }));
  });
  $('#cancelUseCounterBtn')?.addEventListener('click', () => { if (usesForm) usesForm.hidden = true; });
  $('#saveUseCounter')?.addEventListener('click', saveUse);
  usesForm?.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); e.stopPropagation(); saveUse(); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); usesForm.hidden = true; }
  });
}
