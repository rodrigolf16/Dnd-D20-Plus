export const ENCOUNTER_LEFT_HTML = `
        <div class="battle-layout enc-workspace-v3" id="encounterView" data-compact-pane="turn">
          <nav class="enc-compact-bar" id="encCompactBar" aria-label="Secciones de combate">
            <button type="button" class="enc-compact-tab active" data-compact-pane="turn">⚔ Turno</button>
            <button type="button" class="enc-compact-tab" data-compact-pane="turns">👥 Turnos</button>
            <button type="button" class="enc-compact-tab" data-compact-pane="dice">🎲 Dados</button>
            <button type="button" class="enc-compact-tab" data-compact-pane="uses">✦ Usos</button>
            <button type="button" class="enc-compact-tab" data-compact-pane="compendium">📖 Comp.</button>
            <button type="button" class="enc-compact-tab" data-compact-pane="log">📜 Log</button>
          </nav>

          <section class="turn-column enc-col-turn" aria-label="Turno actual">
            <div class="character-card enc-actor-card">
              <div class="enc-actor-top">
                <div class="char-portrait enc-portrait" id="charPortraitBox">
                  <img id="charPortraitImg" class="portrait-img" width="60" height="60" alt="Retrato del personaje" hidden>
                  <div class="portrait-overlay" aria-hidden="true"></div>
                  <div class="rune" id="charRune" aria-hidden="true">✳</div>
                  <span class="portrait-level" id="portraitLevel">NV 05</span>
                </div>

                <div class="enc-actor-id">
                  <span class="section-kicker" id="turnKicker">TURNO ACTUAL</span>
                  <h2 id="characterHeading">Khael <span class="level-tag">NV. 5</span></h2>
                  <div class="muted" id="charCardMeta">Elfo de los bosques · Explorador 5</div>
                </div>

                <div class="enc-actor-btns">
                  <button type="button" class="edit-btn" id="editCharacter" aria-label="Editar combatiente y retrato" title="Editar combatiente y retrato">✎</button>
                  <button type="button" class="outline-btn enc-sheet-btn" id="sheetDetails" title="Abrir ficha completa">📋 Ficha</button>
                </div>
              </div>

              <div class="enc-vitals-block">
                <div class="hp-row enc-hp-row">
                  <span>VIDA (PG)</span>
                  <b id="hpText">53 <small>/ 63</small></b>
                </div>
                <div class="hp-bar"><i style="width:84%" id="hpBar"></i></div>

                <div class="enc-hp-adjust-wrap">
                  <span class="left-hp-label">Ajustar vida (PG):</span>
                  <div class="hp-quick-btns enc-hp-btns" id="cardHpBtns">
                    <button type="button" id="hpMinus5" aria-label="Restar 5 puntos de golpe" title="Restar 5 PG">-5</button>
                    <button type="button" id="hpMinus1" aria-label="Restar 1 punto de golpe" title="Restar 1 PG">-1</button>
                    <button type="button" id="hpPlus1" aria-label="Sumar 1 punto de golpe" title="Sumar 1 PG">+1</button>
                    <button type="button" id="hpPlus5" aria-label="Sumar 5 puntos de golpe" title="Sumar 5 PG">+5</button>
                    <button type="button" class="left-hp-custom-btn" id="hpCustomBtn" aria-label="Elegir daño, curación o valor exacto de PG" title="Elegir daño, curación o valor exacto de PG">✎ Otro</button>
                  </div>
                </div>

                <div class="stat-row enc-kpi-row">
                  <div><span>CA</span><b id="statAc">17</b></div>
                  <div><span>MOVIMIENTO</span><b id="statMove">10,5 m</b></div>
                  <div><span>INICIATIVA</span><b id="statInit">+12</b></div>
                  <div><span>PERC. PASIVA</span><b id="statPerc">PP 17</b></div>
                </div>

                <div class="enc-cond-controls">
                  <div class="condition-badges" id="conditionBadges"></div>
                  <select id="encConditionSelect" class="left-cond-select enc-cond-select" aria-label="Añadir estado o condición 2024"></select>
                </div>

                <details class="enc-extra-details">
                  <summary>Atributos (FUE–CAR) y rasgos pasivos</summary>
                  <div class="ability-row" id="abilityRow"></div>
                  <div class="passive-traits enc-passive-traits" id="passiveTraits"></div>
                </details>
              </div>
            </div>

            <div class="resources enc-economy-bar">
              <div class="enc-economy-head">
                <span class="section-kicker">ECONOMÍA DEL TURNO</span>
                <span class="enc-economy-meta" id="resourceSummary"></span>
                <button type="button" class="mini-link" id="resetTurnResourcesBtn" title="Restaurar recursos de este turno">↺ Restaurar</button>
              </div>
              <div class="resource-grid enc-economy-grid">
                <div class="resource enc-econ-pill" data-resource="action"><span class="resource-icon" aria-hidden="true">◉</span><span><b>Acción</b><small>Disponible</small></span><i aria-hidden="true"></i></div>
                <div class="resource enc-econ-pill" data-resource="bonus"><span class="resource-icon bonus-icon" aria-hidden="true">◒</span><span><b>Adicional</b><small>Libre</small></span><i aria-hidden="true"></i></div>
                <div class="resource enc-econ-pill" data-resource="movement"><span class="resource-icon move-icon" aria-hidden="true">⌁</span><span><b>Movimiento</b><small>10,5 m</small></span><i aria-hidden="true"></i></div>
                <div class="resource enc-econ-pill" data-resource="reaction"><span class="resource-icon react-icon" aria-hidden="true">ϟ</span><span><b>Reacción</b><small>Lista</small></span><i aria-hidden="true"></i></div>
              </div>
            </div>

            <div class="action-area enc-actions-panel">
              <div class="enc-actions-head">
                <div class="enc-action-tabs" id="encActionTabs" role="tablist" aria-label="Categorías de acciones">
                  <button type="button" class="enc-tab-btn active" role="tab" aria-selected="true" data-action-tab="weapons">⚔ Armas</button>
                  <button type="button" class="enc-tab-btn" role="tab" aria-selected="false" data-action-tab="class">★ Clase y Adic.</button>
                  <button type="button" class="enc-tab-btn" role="tab" aria-selected="false" data-action-tab="spells">✧ Conjuros <span class="enc-tab-badge" id="encSpellsTabCount">0</span></button>
                  <button type="button" class="enc-tab-btn" role="tab" aria-selected="false" data-action-tab="standard">📋 Estándar y Reac.</button>
                </div>
                <button type="button" class="text-btn enc-custom-act-btn" id="customAction" title="Crear acción personalizada">＋ Personalizada</button>
              </div>

              <div class="enc-actions-scroll" id="actionGrid">
                <div class="enc-action-pane" data-action-pane="weapons">
                  <div class="enc-pane-hint" id="mainActionGroupHint">Armas equipadas en mano · 1 clic para anotar dados físicos</div>
                  <div class="action-grid enc-compact-grid" id="weaponActions"></div>
                  <div class="action-grid enc-compact-grid" id="mainActions"></div>
                  <details class="left-stowed-details enc-stowed-box" id="encStowedWeaponsBox" hidden>
                    <summary id="encStowedWeaponsSummary">Otras armas en mochila</summary>
                    <div class="action-grid enc-compact-grid" id="stowedWeaponActions"></div>
                  </details>
                </div>

                <div class="enc-action-pane" data-action-pane="class" hidden>
                  <div class="dm-inline-form" id="customActionInlineForm" hidden>
                    <div class="dm-inline-form-head">
                      <span>＋ Nueva acción personalizada</span>
                      <button type="button" class="mini-link" id="cancelCustomActionBtn" aria-label="Cancelar acción personalizada">×</button>
                    </div>
                    <div class="dm-inline-form-row">
                      <input id="customActionName" placeholder="Nombre (ej. Paso sombrío)…" aria-label="Nombre de la acción personalizada">
                      <select id="customActionKind" aria-label="Tipo de recurso">
                        <option value="action">Acción</option>
                        <option value="bonus">Acción adicional</option>
                        <option value="reaction">Reacción</option>
                        <option value="passive">Rasgo pasivo</option>
                      </select>
                    </div>
                    <div class="dm-inline-form-row">
                      <input id="customActionDice" placeholder="Dados (opcional, ej. 2d6+4)…" aria-label="Dados físicos opcionales">
                      <input id="customActionDesc" placeholder="Efecto o cuándo se activa…" aria-label="Descripción de la acción">
                    </div>
                    <div class="dm-inline-form-actions">
                      <button type="button" class="primary-btn mini-map-btn" id="saveCustomAction">Guardar acción ＋</button>
                    </div>
                  </div>
                  <div class="action-grid enc-compact-grid" id="bonusActions"></div>
                </div>

                <div class="enc-action-pane" data-action-pane="spells" hidden>
                  <div class="enc-spells-list" id="spellActions"></div>
                  <div class="action-grid enc-compact-grid" id="otherActions"></div>
                </div>

                <div class="enc-action-pane" data-action-pane="standard" hidden>
                  <div class="enc-sub-kicker">MOVIMIENTO Y REACCIÓN</div>
                  <div class="action-grid enc-compact-grid" id="movementActions"></div>
                  <div class="action-grid enc-compact-grid" id="reactionActions"></div>
                  <div class="enc-sub-kicker">ACCIONES ESTÁNDAR D&amp;D 2024</div>
                  <div class="action-grid enc-compact-grid" id="standardActions"></div>
                </div>
              </div>
            </div>
          </section>
`;
