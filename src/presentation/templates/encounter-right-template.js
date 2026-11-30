export const ENCOUNTER_RIGHT_HTML = `
          <section class="enc-workbench" id="encWorkbench" aria-label="Herramientas de mesa">
            <div class="enc-tool-tabs" id="encToolTabs" role="tablist" aria-label="Herramientas de apoyo">
              <button type="button" class="enc-tab-btn active" role="tab" aria-selected="true" data-tool-tab="dice">🎲 Dados</button>
              <button type="button" class="enc-tab-btn" role="tab" aria-selected="false" data-tool-tab="uses">✦ Usos <span class="enc-tab-badge" id="encUsesTabCount">0</span></button>
              <button type="button" class="enc-tab-btn" role="tab" aria-selected="false" data-tool-tab="compendium">📖 Compendio</button>
              <button type="button" class="enc-tab-btn" role="tab" aria-selected="false" data-tool-tab="log">📜 Registro <span class="enc-tab-badge" id="encLogTabCount">0</span></button>
            </div>

            <div class="enc-tool-body">
              <div class="enc-tool-pane" data-tool-pane="dice">
                <div class="dice-card enc-dice-pane" id="physicalDiceCard">
                  <div class="side-card-head">
                    <div>
                      <span class="section-kicker">DADOS FÍSICOS EN MESA</span>
                      <h3>Cantidades y resultado</h3>
                    </div>
                    <div class="card-head-tools">
                      <button type="button" class="icon-btn mini-icon-btn detach-mini-btn" id="detachDiceLogBtn" data-detach-view="dice-log" aria-label="Abrir Dados y Registro en ventana aparte" title="Abrir Dados y Registro en ventana aparte">⧉<i class="win-open-dot" hidden aria-hidden="true"></i></button>
                      <button type="button" class="mini-link" id="clearDicePoolBtn" title="Reiniciar selección de dados">Limpiar</button>
                    </div>
                  </div>

                  <p class="dice-helper-text">Tocá cada dado para sumar (clic derecho para restar):</p>
                  <div class="dice-counter-grid" id="diceCounterGrid">
                    <button type="button" class="die-pick" data-die="20"><b>d20</b><span class="die-badge" data-count="20">0</span></button>
                    <button type="button" class="die-pick" data-die="12"><b>d12</b><span class="die-badge" data-count="12">0</span></button>
                    <button type="button" class="die-pick" data-die="10"><b>d10</b><span class="die-badge" data-count="10">0</span></button>
                    <button type="button" class="die-pick" data-die="8"><b>d8</b><span class="die-badge" data-count="8">0</span></button>
                    <button type="button" class="die-pick" data-die="6"><b>d6</b><span class="die-badge" data-count="6">0</span></button>
                    <button type="button" class="die-pick" data-die="4"><b>d4</b><span class="die-badge" data-count="4">0</span></button>
                  </div>

                  <div class="modifier-row">
                    <label for="modifier">Modificador fijo</label>
                    <div>
                      <button type="button" id="minusMod" aria-label="Restar 1 al modificador">−</button>
                      <input id="modifier" value="0" inputmode="numeric" aria-label="Modificador numérico">
                      <button type="button" id="plusMod" aria-label="Sumar 1 al modificador">＋</button>
                    </div>
                  </div>

                  <div class="physical-pool-box" id="physicalPoolBox">
                    <div class="pool-top">
                      <span>CANTIDADES A TIRAR</span>
                      <strong id="poolTotalDiceCount">0 dados</strong>
                    </div>
                    <div class="pool-formula-row">
                      <code id="poolFormulaDisplay">—</code>
                      <button type="button" class="copy-roll-mini" id="copyPoolFormulaBtn" hidden>📋 Copiar</button>
                    </div>
                    <small id="poolBreakdownText">Seleccioná dados arriba o escribí una fórmula (ej. 2d6+1d4+5).</small>
                  </div>

                  <div class="custom-roll">
                    <input id="customDice" placeholder="Fórmula rápida: ej. 2d6+1d4+5…" aria-label="Fórmula de dados físicos">
                    <button type="button" id="loadCustomDice">Cargar</button>
                  </div>

                  <div class="physical-result-entry">
                    <div class="enc-dice-entry-head">
                      <label for="physicalResultInput">RESULTADO EN DADOS FÍSICOS</label>
                      <span class="enc-target-pill" id="physicalDiceTargetLabel">Objetivo: —</span>
                    </div>
                    <div class="result-input-row">
                      <input id="physicalResultInput" type="number" inputmode="numeric" placeholder="Total…" aria-label="Total obtenido en los dados físicos">
                      <input id="physicalResultNote" type="text" placeholder="Motivo (ej. Salv. DES)…" aria-label="Motivo de la tirada">
                    </div>
                    <div class="result-action-btns">
                      <button type="button" class="primary-btn" id="recordPhysicalRollBtn">Anotar resultado ✓</button>
                      <button type="button" class="outline-btn" id="applyPhysicalDamageBtn" title="Restar este resultado de los PG del objetivo seleccionado">− Daño objetivo</button>
                      <button type="button" class="outline-btn" id="applyPhysicalHealBtn" title="Sumar este resultado a los PG del personaje en vista">＋ Curar</button>
                    </div>
                  </div>

                  <div class="roll-result" id="rollResult" aria-live="polite">
                    <span>ÚLTIMO RESULTADO ANOTADO</span>
                    <b>—</b>
                    <small>Aún sin resultados físicos registrados</small>
                  </div>
                </div>
              </div>

              <div class="detached-subtabs" id="detachedDiceSubTabs" role="tablist" aria-label="Panel inferior de dados">
                <button type="button" class="detached-subtab active" role="tab" aria-selected="true" data-dice-sub="log">📜 Registro</button>
                <button type="button" class="detached-subtab" role="tab" aria-selected="false" data-dice-sub="uses">✦ Usos</button>
              </div>
              <div class="enc-tool-pane" data-tool-pane="uses" hidden>
                <div class="uses-card enc-uses-pane">
                  <div class="side-card-head">
                    <div>
                      <span class="section-kicker">RECURSOS DE FICHA</span>
                      <h3>Usos limitados y espacios</h3>
                    </div>
                    <button type="button" class="more-btn" id="addUseCounter" aria-label="Añadir contador de uso limitado" title="Añadir contador personalizado">＋</button>
                  </div>
                  <div class="rest-buttons">
                    <button type="button" id="shortRest">Descanso corto</button>
                    <button type="button" id="longRest">Descanso largo</button>
                  </div>
                  <div class="dm-inline-form" id="usesInlineForm" hidden>
                    <div class="dm-inline-form-head">
                      <span>＋ Nuevo contador de usos</span>
                      <button type="button" class="mini-link" id="cancelUseCounterBtn" aria-label="Cancelar nuevo contador">×</button>
                    </div>
                    <div class="dm-inline-form-row">
                      <input id="useName" placeholder="Nombre (ej. Inspiración bárdica)…" aria-label="Nombre del contador">
                      <input id="useMax" type="number" inputmode="numeric" min="1" value="3" aria-label="Usos máximos" style="max-width:74px">
                    </div>
                    <div class="dm-inline-form-row">
                      <select id="useReset" aria-label="Cuándo se recupera">
                        <option value="long">Descanso largo</option>
                        <option value="short">Descanso corto</option>
                        <option value="either">Corto o largo</option>
                        <option value="never">No se restablece</option>
                      </select>
                      <button type="button" class="primary-btn mini-map-btn" id="saveUseCounter">Añadir ＋</button>
                    </div>
                  </div>
                  <div id="limitedUsesList"></div>
                </div>
              </div>

              <div class="enc-tool-pane" data-tool-pane="compendium" hidden>
                <section class="compendium-panel enc-compendium-pane" id="dmCompendiumPanel">
                  <div class="compendium-head">
                    <div>
                      <span class="section-kicker">COMPENDIO DE FICHA · PHB 2024</span>
                      <h3>Conjuros, Rasgos, Dotes y Equipo</h3>
                    </div>
                    <div class="card-head-tools">
                      <small id="dmCompendiumCount">0 elementos</small>
                      <button type="button" class="icon-btn mini-icon-btn detach-mini-btn" id="detachCompendiumBtn" data-detach-view="compendium" aria-label="Abrir Compendio en ventana aparte" title="Abrir Compendio en ventana aparte">⧉<i class="win-open-dot" hidden aria-hidden="true"></i></button>
                    </div>
                  </div>
                  <div class="compendium-controls">
                    <input type="search" id="dmCompendiumSearch" class="compendium-search" autocomplete="off" aria-label="Buscar en el compendio de ficha" placeholder="Buscar conjuro, rasgo, dote, arma o equipo…">
                    <select id="dmCompendiumScope" class="compendium-scope" aria-label="Alcance de búsqueda">
                      <option value="current">👤 Personaje actual</option>
                      <option value="party">👥 Toda la party</option>
                    </select>
                  </div>
                  <div class="compendium-cats">
                    <button type="button" class="comp-cat-btn active" data-comp-cat="all">Todo</button>
                    <button type="button" class="comp-cat-btn" data-comp-cat="spells">✧ Conjuros</button>
                    <button type="button" class="comp-cat-btn" data-comp-cat="features">★ Rasgos</button>
                    <button type="button" class="comp-cat-btn" data-comp-cat="feats">◆ Dotes</button>
                    <button type="button" class="comp-cat-btn" data-comp-cat="weapons">⚔ Armas</button>
                    <button type="button" class="comp-cat-btn" data-comp-cat="skills">🎲 Habilidades</button>
                    <button type="button" class="comp-cat-btn" data-comp-cat="equipment">🎒 Equipo</button>
                  </div>
                  <div class="compendium-list" id="dmCompendiumList"></div>
                </section>
              </div>
              <div class="enc-tool-pane" data-tool-pane="log" hidden>
                <div class="log-panel enc-log-pane">
                  <div class="log-head">
                    <div><span class="section-kicker">REGISTRO DE COMBATE</span><b>Historial de tiradas y turnos</b></div>
                    <div class="log-actions">
                      <button type="button" class="text-btn" id="copyLogBtn">Copiar</button>
                      <button type="button" class="text-btn" id="clearLog">Limpiar</button>
                    </div>
                  </div>
                  <div class="log-list" id="logList"></div>
                </div>
              </div>
            </div>
          </section>

          <aside class="right-column enc-turns-col" id="encTurnsPanel" aria-label="Orden de turnos y objetivos">
            <div class="turns-panel-head">
              <div class="turns-head-title">
                <span class="section-kicker">TURNOS Y OBJETIVOS</span>
                <span class="turns-round-badge" id="encTurnsRoundBadge">R1</span>
              </div>
              <div class="turns-head-actions">
                <button type="button" class="icon-btn mini-icon-btn" id="addTarget" aria-label="Añadir adversario" title="Añadir adversario">＋</button>
                <button type="button" class="icon-btn mini-icon-btn" id="editInitiative" aria-label="Editar iniciativas" title="Cargar iniciativas físicas">✎</button>
                <button type="button" class="icon-btn mini-icon-btn" id="encSwapInitBtn" aria-label="Intercambiar iniciativas" title="Intercambiar lugar entre dos combatientes">⇄</button>
              </div>
            </div>

            <div class="enc-turns-list" id="targetList"></div>

            <div class="turns-panel-foot">
              <button type="button" class="primary-btn turns-next-btn" id="encNextTurnBtn" title="Avanzar al siguiente turno">Siguiente turno →</button>
              <button type="button" class="outline-btn turns-reset-btn" id="encRestoreTurnBtn" aria-label="Restaurar recursos del turno actual" title="Restaurar recursos del turno">↺</button>
            </div>
          </aside>

          <div class="enc-compact-foot" id="encCompactFoot">
            <button type="button" class="outline-btn" id="encCompactRestoreBtn" title="Restaurar recursos del turno">↺ Turno</button>
            <button type="button" class="outline-btn" id="encCompactInitBtn" title="Cargar iniciativas">✎ Inic.</button>
            <button type="button" class="primary-btn enc-compact-next" id="encCompactNextBtn">Siguiente turno →</button>
          </div>
        </div>
`;
