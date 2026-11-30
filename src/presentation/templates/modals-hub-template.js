export const MODALS_HUB_HTML = `
  <!-- PANEL UNIFICADO: MESA, AJUSTES, IMPORTAR, NIVEL20 Y GUÍA -->
  <dialog id="tableHubDialog" class="dm-modal dm-modal-hub">
    <form method="dialog" class="dm-shell-form">
      <div class="dm-shell-head">
        <div>
          <span class="section-kicker">MESA DM · HERRAMIENTAS</span>
          <h2 id="tableHubTitle">Mesa y ajustes</h2>
        </div>
        <button type="button" class="dialog-close" data-close-dialog aria-label="Cerrar herramientas de mesa">×</button>
      </div>

      <div class="dm-tabs-bar" id="tableHubTabs" role="tablist" aria-label="Herramientas de mesa">
        <button type="button" class="dm-tab-btn active" role="tab" aria-selected="true" data-hub-tab="settings">⚙ Encuentro</button>
        <button type="button" class="dm-tab-btn" role="tab" aria-selected="false" data-hub-tab="import">♙ Importar y Datos</button>
        <button type="button" class="dm-tab-btn" role="tab" aria-selected="false" data-hub-tab="nivel20">🔗 Nivel20</button>
        <button type="button" class="dm-tab-btn" role="tab" aria-selected="false" data-hub-tab="help">? Guía y Atajos</button>
      </div>

      <div class="dm-shell-body">
        <!-- PESTAÑA 1: ENCUENTRO Y PERSISTENCIA -->
        <div class="hub-pane" data-hub-pane="settings">
          <label class="dread-toggle">
            <input type="checkbox" id="skipDefeatedCheck" checked>
            <span>
              <b>Saltar adversarios fuera de combate</b>
              <small>Al pasar turno, omite automáticamente enemigos con 0 PG o derrotados.</small>
            </span>
          </label>

          <div class="n20-actions-grid">
            <button type="button" class="outline-btn" id="exportEncounterBtn">⇩ Exportar encuentro JSON</button>
            <button type="button" class="outline-btn" id="importEncounterBtn">⇧ Cargar encuentro JSON</button>
            <input type="file" id="encounterFileInput" accept=".json,application/json" hidden>
          </div>

          <div class="danger-zone">
            <div>
              <b>Reiniciar encuentro</b>
              <small>Restaura las 6 fichas originales de la campaña, ronda 1 y quita enemigos añadidos.</small>
            </div>
            <button type="button" class="danger-btn" id="resetEncounterBtn">Reiniciar todo</button>
          </div>
        </div>

        <!-- PESTAÑA 2: IMPORTAR PERSONAJES, ACCIONES JSON Y REFERENCIAS -->
        <div class="hub-pane" data-hub-pane="import" hidden>
          <p>Traé un personaje desde JSON, sumá acciones propias o abrí la edición rápida del combatiente visible.</p>
          <label class="field-label">
            Al importar un personaje JSON:
            <select id="importModeSelect">
              <option value="add">Añadir como nuevo personaje al encuentro</option>
              <option value="replace">Actualizar el personaje visible actualmente</option>
            </select>
          </label>
          <div class="import-options">
            <button type="button" id="jsonImport">
              <span aria-hidden="true">⇧</span>
              <b>Importar archivo de personaje (JSON)</b>
              <small>Nombre, nivel, clase, PG, CA, velocidad, retrato, atributos, armas y conjuros.</small>
            </button>
            <button type="button" id="customManual">
              <span aria-hidden="true">▤</span>
              <b>Importar acciones o rasgos propios (JSON)</b>
              <small>Añade acciones y rasgos personalizados al combatiente visible.</small>
            </button>
            <button type="button" id="manualEntry">
              <span aria-hidden="true">✎</span>
              <b>Editar combatiente actual a mano</b>
              <small>Abre el editor rápido para cambiar nombre, retrato, PG, CA o iniciativa.</small>
            </button>
            <input type="file" id="fileInput" accept=".json,application/json" hidden>
            <input type="file" id="manualFile" accept=".json,application/json" hidden>
          </div>

          <details class="dm-optional-group">
            <summary>Etiquetas de manuales de referencia</summary>
            <div class="manual-list">
              <div>
                <span class="book-cover">PHB</span>
                <span><b>Manual del jugador</b><small>Referencia D&amp;D 2024</small></span>
                <button type="button" class="manual-add" data-manual="Manual del jugador">＋ Activar</button>
              </div>
              <div>
                <span class="book-cover red">DMG</span>
                <span><b>Guía del Dungeon Master</b><small>Referencia de campaña</small></span>
                <button type="button" class="manual-add" data-manual="Guía del Dungeon Master">＋ Activar</button>
              </div>
            </div>
          </details>
        </div>

        <!-- PESTAÑA 3: NIVEL20 -->
        <div class="hub-pane" data-hub-pane="nivel20" hidden>
          <p>Guardá el enlace de tu campaña en Nivel20 para abrir tus fichas originales junto al Panel DM.</p>
          <label class="field-label">
            Enlace de campaña en Nivel20
            <input id="n20UrlInput" type="url" placeholder="https://nivel20.com/games/…">
          </label>
          <div class="n20-actions-grid">
            <button type="button" class="outline-btn" id="openN20SiteBtn">↗ Abrir Nivel20</button>
            <button type="button" class="primary-btn" id="saveN20Settings">Guardar enlace <span>✓</span></button>
          </div>
        </div>

        <!-- PESTAÑA 4: GUÍA ACTUALIZADA Y ATAJOS -->
        <div class="hub-pane" data-hub-pane="help" hidden>
          <div class="help-list">
            <div>
              <b>1. Mapa Táctico en 3 columnas + TV en vivo</b>
              <p>A la izquierda ves al personaje en turno y sus acciones; al centro, el mapa; a la derecha, los turnos. Abrí <b>⚙ Preparar mapa</b> (<kbd>P</kbd>) para escenas, luz, paredes y reserva.</p>
            </div>
            <div>
              <b>2. Anotá dados físicos o clic derecho sobre fichas</b>
              <p>Tocá un arma o conjuro para ver los dados exactos a tirar, o hacé <b>clic derecho</b> sobre cualquier ficha o terreno para acciones rápidas con flecha de alcance.</p>
            </div>
            <div>
              <b>3. Vista de Encuentro y herramientas de apoyo</b>
              <p>En <b>Encuentro</b> (<kbd>2</kbd>) tenés en pestañas la calculadora de dados físicos, usos limitados, compendio de la party y registro de combate.</p>
            </div>
          </div>
          <div class="hub-shortcuts-grid" aria-label="Atajos de teclado del DM y TV">
            <div class="hub-shortcut-item"><span>Ir al Mapa Táctico</span><kbd>1</kbd></div>
            <div class="hub-shortcut-item"><span>Ir a Vista Encuentro</span><kbd>2</kbd></div>
            <div class="hub-shortcut-item"><span>Abrir/cerrar menú</span><kbd>M</kbd></div>
            <div class="hub-shortcut-item"><span>Abrir esta guía</span><kbd>?</kbd></div>
            <div class="hub-shortcut-item"><span>Preparar mapa</span><kbd>P</kbd></div>
            <div class="hub-shortcut-item"><span>Regla de distancia</span><kbd>R</kbd></div>
            <div class="hub-shortcut-item"><span>Modo Mazmorra</span><kbd>D</kbd></div>
            <div class="hub-shortcut-item"><span>Plegar paneles mapa</span><kbd>[ / ]</kbd></div>
            <div class="hub-shortcut-item"><span>Acercar / Alejar mapa</span><kbd>+ / −</kbd></div>
            <div class="hub-shortcut-item"><span>Encuadrar mapa</span><kbd>0</kbd></div>
            <div class="hub-shortcut-item"><span>Cerrar trazo de pared</span><kbd>Enter / Der.</kbd></div>
            <div class="hub-shortcut-item"><span>Cerrar 1 capa / salir</span><kbd>Esc</kbd></div>
            <div class="hub-shortcut-item"><span>TV: Pantalla completa</span><kbd>F</kbd></div>
            <div class="hub-shortcut-item"><span>TV: Turnos / Encuadrar</span><kbd>T / 0</kbd></div>
          </div>
        </div>
      </div>

      <div class="dialog-buttons dm-shell-foot">
        <button type="button" class="primary-btn" data-close-dialog>Cerrar <span>✓</span></button>
      </div>
    </form>
  </dialog>
`;
