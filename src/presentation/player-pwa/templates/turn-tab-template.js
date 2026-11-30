export const TURN_TAB_HTML = `
      <!-- TAB 1: TURNO GUIADO Y DADOS FÍSICOS -->
      <section class="tab-pane active" id="paneTurn" data-pane="turn" role="tabpanel" aria-labelledby="tabBtnTurn">
        <section class="waiting-turn-card" id="waitingTurnCard" aria-live="polite" hidden>
          <div class="waiting-turn-head">
            <span class="turn-banner-badge" id="waitingRoundBadge">RONDA 1</span>
            <span class="guide-tag" id="waitingQueueBadge">En espera</span>
          </div>
          <h2 id="waitingTurnTitle">Esperando tu turno</h2>
          <p id="waitingTurnDesc"></p>
          <div class="waiting-queue-strip" id="waitingQueueStrip"></div>
          <div class="waiting-actions-row">
            <button type="button" class="btn-outline" id="togglePlanAheadBtn">👁 Planear mi próximo turno</button>
          </div>
        </section>

        <div class="mobile-targets-strip" id="mobileTargetsStrip" hidden></div>

        <section class="active-move-panel" id="activeMovePanel" hidden>
          <div class="active-move-top">
            <button type="button" class="back-move-btn" id="backToChoicesBtn">← Cambiar acción</button>
            <span class="mini-tag mastery" id="activeMoveCostBadge">1 Acción</span>
          </div>
          <div class="active-move-head">
            <span class="kicker" id="activeMoveKicker">ACCIÓN ELEGIDA</span>
            <h2 id="activeMoveTitle">Atacar con arma</h2>
            <p id="activeMoveDesc"></p>
          </div>

          <div class="mods-card" id="activeMoveModsWrap">
            <div class="mods-row">
              <div class="seg-control" role="group" aria-label="Modo de tirada d20">
                <button type="button" class="seg-btn active" data-roll-mode="normal">Normal</button>
                <button type="button" class="seg-btn" data-roll-mode="advantage">Ventaja <small>2×d20↑</small></button>
                <button type="button" class="seg-btn" data-roll-mode="disadvantage">Desvent. <small>2×d20↓</small></button>
              </div>
              <button type="button" class="crit-toggle" id="critToggleBtn" aria-pressed="false">💥 Crítico ×2</button>
            </div>
            <div class="class-mods" id="classModsBar" hidden></div>
          </div>

          <div class="active-move-dice" id="activeMoveDiceBox"></div>
          <div class="mastery-note" id="activeMoveNote" hidden></div>

          <div class="waiting-dm-box" id="activeMoveWaitingBox" aria-live="polite" hidden>
            <span class="waiting-dot" aria-hidden="true"></span>
            <div>
              <b>Avisado al DM</b>
              <small>Tirá estos dados físicos en la mesa y cantale el resultado. Cuando lo cargue vas a ver cómo seguir.</small>
            </div>
          </div>

          <div class="active-move-actions">
            <button type="button" class="btn-primary move-confirm-btn" id="sendMoveBtn">📤 Enviar acción al DM</button>
            <button type="button" class="btn-outline" id="continueTurnBtn" hidden>Elegir otra acción</button>
          </div>

          <div class="dice3d-panel" id="dice3dPanel" hidden>
            <span class="kicker" id="dice3dKicker">🎲 DADOS VIRTUALES (SE VEN EN EL TV CON SONIDO)</span>
            <div id="dice3dSlot"></div>
          </div>
        </section>

        <div class="turn-choices-panel" id="turnChoicesPanel">
          <div class="planning-mode-banner" id="planningModeBanner" hidden>
            <b>🧭 Planeando tu próximo turno</b>
            <small>Mirá qué podés hacer y tocá cualquier acción para ver tus dados. Tus Reacciones siguen activas ahora.</small>
          </div>

          <div class="turn-done-callout" id="turnDoneCallout" hidden>
            <b>✓ Acciones principales listas</b>
            <p>Ya usaste tu acción, adicional y movimiento. Tocá <b>Fin de turno</b> abajo cuando termines.</p>
          </div>

          <div id="weaponChoicesWrap">
            <div class="block-head">
              <h2>⚔ Atacar (En mano)</h2>
              <div class="block-head-right">
                <span class="block-hint" id="attackBlockHint">1 Acción</span>
                <button type="button" class="mini-swap-btn" id="quickSwapWeaponBtn" aria-expanded="false" aria-controls="quickWeaponSwapPanel">🔄 Cambiar arma</button>
              </div>
            </div>
            <div class="quick-swap-panel" id="quickWeaponSwapPanel" hidden>
              <label class="inv-combat-rule-toggle">
                <input type="checkbox" id="quickCombatSwapToggle" checked>
                <span>En combate: cambiar arma gasta <b>Acción Adicional</b></span>
              </label>
              <div class="card-stack" id="quickWeaponSwapList"></div>
            </div>
            <div class="choice-grid" id="weaponCards"></div>
          </div>

          <div id="moveChoicesWrap">
            <div class="block-head">
              <h2>⌁ Moverse</h2>
              <span class="block-hint" id="moveBlockHint">Movimiento</span>
            </div>
            <div class="move-quick-row" id="moveCards"></div>
          </div>

          <div id="turnSpellsWrap" hidden>
            <div class="block-head">
              <h2>✧ Lanzar conjuro</h2>
              <span class="block-hint" id="turnSpellsHint">Máx. 1 espacio/turno</span>
            </div>
            <div class="choice-grid" id="turnSpellCards"></div>
          </div>

          <div id="bonusChoicesWrap">
            <div class="block-head">
              <h2>⚡ Acción adicional</h2>
              <span class="block-hint">1 por turno</span>
            </div>
            <div class="choice-grid" id="bonusCards"></div>
          </div>

          <div id="stdChoicesWrap">
            <details class="std-details">
              <summary>
                <span>📖 Otras acciones (Correr, Esquivar, Buscar, Estudiar, Sin armas…)</span>
                <i aria-hidden="true">▾</i>
              </summary>
              <div class="choice-grid std-stack" id="standardCards"></div>
            </details>
          </div>

          <div id="reactionChoicesWrap">
            <div class="block-head">
              <h2>🛡 Reacciones</h2>
              <span class="block-hint">Listas dentro o fuera de tu turno</span>
            </div>
            <div class="choice-grid" id="reactionCards"></div>
          </div>

          <button type="button" class="spent-toggle-btn" id="toggleSpentMovesBtn" hidden>Ver acciones ya gastadas</button>
        </div>

        <div class="end-turn-bar" id="endTurnBar">
          <button type="button" class="end-turn-btn" id="endTurnBtn">✓ Fin de turno</button>
          <small id="endTurnHint">Avisa al DM y pasa al siguiente turno.</small>
        </div>
      </section>
`;
