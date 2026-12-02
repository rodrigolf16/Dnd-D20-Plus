import { $, $$, showToast } from '../shared/dom.js';
import {
  consumeLocalMove,
  getSelectedCharacter,
  getTurnResources,
  isLiveConnected,
  pwaState,
  resetLocalTurnTracker
} from './pwa-state.js';

export function wireTurnWizardEvents({ liveClient, getActiveDiceMeta, onRenderApp, onRenderTurn }) {
  const returnToChoices = () => {
    pwaState.selectedMove = null;
    if (isLiveConnected()) liveClient.sendPlayerPreview(null);
    onRenderApp();
  };
  $('#backToChoicesBtn').addEventListener('click', returnToChoices);

  $('#sendMoveBtn').addEventListener('click', () => {
    const c = getSelectedCharacter();
    const move = pwaState.selectedMove;
    if (!c || !move) return;
    if (isLiveConnected()) {
      const diceMeta = getActiveDiceMeta();
      const targetObj = (c.visibleTargets || []).find(t => t.id === pwaState.selectedTargetId) || null;
      const sent = liveClient.sendPlayerAction({
        characterId: c.id,
        characterName: c.name,
        targetId: targetObj?.id || '',
        targetName: targetObj?.name || '',
        moveId: move.id || '',
        kind: move.kind,
        attackMode: move.attackMode || 'normal',
        resourceKind: move.resourceKind || 'action',
        spendsSlot: Boolean(move.spendsSlot),
        title: move.title,
        weaponName: move.weaponName || '',
        spellName: move.spellName || '',
        standardId: move.standardId || '',
        distanceMeters: move.distanceMeters || 0,
        rollMode: pwaState.rollMode,
        critMode: pwaState.critMode,
        classMods: { ...pwaState.classMods },
        diceSummary: diceMeta?.diceSummary || move.preview || '',
        modifiersLabel: diceMeta?.modifiersLabel || ''
      });
      if (sent) {
        pwaState.selectedMove = null;
        onRenderApp();
        showToast(`✓ ${move.title} aplicada · recursos actualizados`, '#playerToast', 2400);
      }
    } else {
      consumeLocalMove(c, move);
      pwaState.selectedMove = null;
      onRenderApp();
      showToast(`✓ ${move.title} descontada`, '#playerToast', 2200);
    }
  });

  $('#toggleSpentMovesBtn').addEventListener('click', () => {
    pwaState.showSpentOptions = !pwaState.showSpentOptions;
    onRenderApp();
  });

  $('#endTurnBtn').addEventListener('click', () => {
    const c = getSelectedCharacter();
    if (!c) return;
    if (isLiveConnected()) {
      if (pwaState.livePayload?.activeTurnId !== c.id) {
        showToast('Todavía no es tu turno activo en la mesa', '#playerToast', 2600);
        return;
      }
      if (liveClient.sendEndTurn(c.id, c.name)) {
        pwaState.selectedMove = null;
        onRenderApp();
        showToast('✓ Fin de turno enviado', '#playerToast', 2400);
      }
    } else {
      resetLocalTurnTracker(c);
      pwaState.selectedMove = null;
      onRenderApp();
      showToast('✓ Recursos listos para la próxima ronda', '#playerToast', 2400);
    }
  });

  $$('.seg-btn').forEach(btn => btn.addEventListener('click', () => {
    pwaState.rollMode = btn.dataset.rollMode;
    const c = getSelectedCharacter();
    if (c) onRenderTurn(c, getTurnResources(c));
  }));

  $('#critToggleBtn').addEventListener('click', () => {
    pwaState.critMode = !pwaState.critMode;
    const c = getSelectedCharacter();
    if (c) onRenderTurn(c, getTurnResources(c));
  });
}
