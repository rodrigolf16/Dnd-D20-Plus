import { INVENTORY_SECTIONS_HTML } from './inventory-tab-template.js';

export const CHECKS_SHEET_MODALS_HTML = `
      <!-- TAB 3: TIRADAS Y FICHA -->
      <section class="tab-pane" id="paneChecks" data-pane="checks" role="tabpanel" aria-labelledby="tabBtnChecks">
        <div class="subtab-bar" role="tablist" aria-label="Secciones de tiradas y ficha">
          <button type="button" class="subtab-btn active" data-subtab="rolls" role="tab" aria-selected="true">🎲 Tiradas rápidas</button>
          <button type="button" class="subtab-btn" data-subtab="sheet" role="tab" aria-selected="false">📜 Ficha y Equipo</button>
        </div>

        <div class="subtab-pane active" id="subpaneRolls" data-subpane="rolls">
          <div class="check-spotlight" id="checkSpotlight" aria-live="polite">
            <div class="spotlight-top">
              <span class="kicker" id="spotlightKicker">TIRÁ EN LA MESA</span>
              <div class="mini-seg" role="group" aria-label="Modo de tirada">
                <button type="button" class="mini-seg-btn active" data-check-mode="normal">1×d20</button>
                <button type="button" class="mini-seg-btn" data-check-mode="advantage">Vent.</button>
                <button type="button" class="mini-seg-btn" data-check-mode="disadvantage">Desv.</button>
              </div>
            </div>
            <div class="spotlight-body">
              <b id="spotlightName">Percepción</b>
              <div class="spotlight-dice" id="spotlightDice">1 × d20 + 7</div>
            </div>
            <small id="spotlightHint">Tocá cualquier atributo, salvación o habilidad abajo para ver qué dado físico tirar.</small>
            <div class="spotlight-actions">
              <button type="button" class="btn-virtual-die spotlight-roll-btn" id="spotlightRollTvBtn">🎲 Tirar en el TV</button>
            </div>
          </div>

          <div class="free-dice-card">
            <div class="block-head">
              <h2>🎲 Dados virtuales rápidos (TV)</h2>
              <span class="block-hint">1 toque · animación y sonido</span>
            </div>
            <div id="freeDiceWrap"></div>
          </div>

          <div class="block-head">
            <h2>Atributos</h2>
            <span class="block-hint">Tocá para ver tirada</span>
          </div>
          <div class="abilities-grid" id="abilitiesGrid"></div>

          <div class="block-head">
            <h2>Tiradas de salvación</h2>
            <span class="block-hint">1 × d20 + bono</span>
          </div>
          <div class="saves-grid" id="savesGrid"></div>

          <div class="block-head">
            <h2>Habilidades</h2>
            <input type="search" id="skillSearch" class="skill-search" aria-label="Filtrar habilidades" autocomplete="off" placeholder="Filtrar (ej. Sigilo)…">
          </div>
          <div class="skills-list" id="skillsList"></div>
        </div>

        <div class="subtab-pane" id="subpaneSheet" data-subpane="sheet">
          <div class="sheet-stats-strip" aria-label="Estadísticas base">
            <div class="stat-chip"><span>CA</span><b id="pStatAc">17</b></div>
            <div class="stat-chip"><span>VEL</span><b id="pStatSpeed">10,5 m</b></div>
            <div class="stat-chip"><span>INIC</span><b id="pStatInit">+12</b></div>
            <div class="stat-chip"><span>PP</span><b id="pStatPp">17</b></div>
          </div>

          ${INVENTORY_SECTIONS_HTML}

          <details class="sheet-details" open>
            <summary>
              <span>★ Maestrías con armas</span>
              <i aria-hidden="true">▾</i>
            </summary>
            <div class="sheet-details-body">
              <button type="button" class="mob-prep-inline-btn" id="openMobPrepMasteriesBtn">⚙ Elegir maestrías de la sesión</button>
              <div class="card-stack" id="masteriesList"></div>
            </div>
          </details>

          <details class="sheet-details" open>
            <summary>
              <span>✦ Rasgos y dotes</span>
              <i aria-hidden="true">▾</i>
            </summary>
            <div class="sheet-details-body">
              <div class="card-stack" id="featuresList"></div>
            </div>
          </details>

          <details class="sheet-details" id="liveInitSection" hidden>
            <summary>
              <span>⚔ Orden de combate <small id="liveInitRound">Ronda 1</small></span>
              <i aria-hidden="true">▾</i>
            </summary>
            <div class="sheet-details-body">
              <div class="init-order-list" id="liveInitList"></div>
            </div>
          </details>

          <details class="sheet-details">
            <summary>
              <span>📜 Perfil, competencias e idiomas</span>
              <i aria-hidden="true">▾</i>
            </summary>
            <div class="sheet-details-body">
              <div class="info-card" id="sheetProfileCard"></div>
            </div>
          </details>
        </div>
      </section>
    </main>

    <!-- NAVEGACIÓN INFERIOR MÓVIL (3 PESTAÑAS) -->
    <nav class="bottom-nav" role="tablist" aria-label="Navegación principal">
      <button type="button" class="nav-tab active" id="tabBtnTurn" data-tab="turn" role="tab" aria-selected="true">
        <span class="nav-ico" aria-hidden="true">⚔</span>
        <span>Turno</span>
      </button>
      <button type="button" class="nav-tab" id="spellsNavTab" data-tab="spells" role="tab" aria-selected="false">
        <span class="nav-ico" aria-hidden="true">✧</span>
        <span id="spellsNavLabel">Conjuros</span>
      </button>
      <button type="button" class="nav-tab" id="tabBtnChecks" data-tab="checks" role="tab" aria-selected="false">
        <span class="nav-ico" aria-hidden="true">🎲</span>
        <span>Tiradas y Ficha</span>
      </button>
    </nav>
  </div>

  <!-- MODAL: CONEXIÓN EN VIVO CON EL DM -->
  <dialog id="connectDialog" class="mobile-dialog">
    <form method="dialog">
      <button type="button" class="dialog-close" data-close-dialog aria-label="Cerrar">×</button>
      <span class="kicker">CONEXIÓN CON LA MESA</span>
      <h2>Conectar con el DM</h2>
      <p class="dialog-copy">
        Tu guía funciona siempre <b>sin internet</b>. Si el DM abrió una mesa en vivo, escribí el código o escaneá su QR para recibir <b>turnos y vida en vivo</b>.
      </p>

      <div class="sync-status-box" id="syncStatusBox">
        <i class="dot" aria-hidden="true"></i>
        <div>
          <b id="syncModalTitle">Sin conexión</b>
          <small id="syncModalDetail">Usando las fichas guardadas en tu celular.</small>
        </div>
      </div>

      <label class="field-label">
        Código de sala del DM
        <input id="roomCodeInput" type="text" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Ej. A7K9M2…" maxlength="12">
      </label>

      <div class="dialog-actions">
        <button type="button" class="btn-outline" id="forceReloadPwaBtn" title="Buscar actualización de la app">↻ Actualizar app</button>
        <button type="button" class="btn-outline" id="disconnectRoomBtn" hidden>Desconectar</button>
        <button type="button" class="btn-primary" id="connectRoomBtn" data-primary-submit>Conectar <span>→</span></button>
      </div>
    </form>
  </dialog>

  <div class="toast" id="playerToast" role="status" aria-live="polite"></div>
`;
