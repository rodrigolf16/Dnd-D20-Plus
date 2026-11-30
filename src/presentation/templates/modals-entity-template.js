export const MODALS_ENTITY_HTML = `
  <!-- MODAL: AÑADIR ADVERSARIO -->
  <dialog id="combatantDialog" class="dm-modal dm-modal-enemy">
    <form method="dialog" class="dm-shell-form">
      <div class="dm-shell-head">
        <div>
          <span class="section-kicker">ENCUENTRO</span>
          <h2>Añadir adversario</h2>
        </div>
        <button type="button" class="dialog-close" data-close-dialog aria-label="Cerrar añadir adversario">×</button>
      </div>

      <div class="dm-shell-body">
        <div class="n20-creature-bar">
          <label class="field-label">
            Bestiario Nivel20 (D&D 2024) — buscá o elegí una criatura
            <div class="n20-creature-row">
              <input id="enemyNivel20Url" type="text" data-enter-next spellcheck="false" placeholder="Buscar (ej. lobo, goblin, oso) o pegar URL…">
              <select id="enemyNivel20Cat" aria-label="Filtrar categoría Nivel20">
                <option value="">Todas</option>
                <option value="beast">Bestias</option>
                <option value="monster">Monstruos</option>
                <option value="npc">PNJs</option>
              </select>
              <button type="button" class="outline-btn" id="importEnemyNivel20Btn" aria-label="Buscar en Bestiario Nivel20">🔍</button>
            </div>
          </label>
          <div class="n20-bestiary-list" id="enemyBestiaryResults" role="listbox" aria-label="Criaturas de Nivel20"></div>
          <div class="n20-bestiary-pager" id="enemyBestiaryPager" hidden>
            <button type="button" class="mini-btn" id="enemyBestiaryPrev">◂ Ant.</button>
            <span id="enemyBestiaryPage">Pág. 1</span>
            <button type="button" class="mini-btn" id="enemyBestiaryNext">Sig. ▸</button>
          </div>
          <small class="n20-creature-status" id="enemyNivel20Status" hidden></small>
        </div>

        <div class="form-grid">
          <label class="field-label">Nombre<input id="enemyName" placeholder="Ej. Hobgoblin, Lobo…"></label>
          <label class="field-label">Cantidad<input id="enemyCount" type="number" inputmode="numeric" min="1" max="20" value="1"></label>
          <label class="field-label">PG (actuales / máximos)<input id="enemyHp" value="25/25"></label>
          <label class="field-label">Clase de armadura (CA)<input id="enemyAc" type="number" inputmode="numeric" min="1" value="15"></label>
        </div>

        <label class="dread-toggle">
          <input type="checkbox" id="enemyStageCheck" checked>
          <span>
            <b>Enviar a la Reserva del DM (fuera del mapa)</b>
            <small>No aparece a los jugadores hasta que lo arrastres al mapa táctico.</small>
          </span>
        </label>

        <details class="dm-optional-group">
          <summary>Ataque, velocidad, iniciativa e imagen (opcional)</summary>
          <div class="form-grid">
            <label class="field-label">Velocidad (m)<input id="enemySpeed" value="9 m"></label>
            <label class="field-label">Iniciativa física<input id="enemyInitRoll" type="number" inputmode="numeric" placeholder="Ej. 14…"></label>
            <label class="field-label">Mod. iniciativa<input id="enemyInit" type="number" inputmode="numeric" value="1"></label>
            <label class="field-label">Bonificador ataque<input id="enemyAtk" type="number" inputmode="numeric" value="5"></label>
            <label class="field-label span-2">Daño del ataque<input id="enemyDmg" value="1d8+3"></label>
            <label class="field-label span-2">
              Imagen (vacío = búsqueda automática por nombre)
              <input id="enemyImageUrl" placeholder="Pegá una URL o subí un archivo…">
            </label>
          </div>
          <div class="n20-actions-grid">
            <button type="button" class="outline-btn" id="uploadEnemyImgBtn">⇧ Subir imagen</button>
            <button type="button" class="outline-btn" id="searchEnemyGoogleBtn">🔍 Google Imágenes</button>
            <input type="file" id="enemyImageFile" accept="image/*" hidden>
          </div>
        </details>
      </div>

      <div class="dialog-buttons dm-shell-foot">
        <button type="button" class="outline-btn" data-close-dialog>Cancelar</button>
        <button type="button" class="primary-btn" id="saveEnemy" data-primary-submit>Añadir adversario <span>＋</span></button>
      </div>
    </form>
  </dialog>

  <!-- MODAL: EDITAR COMBATIENTE Y STATS -->
  <dialog id="editDialog" class="dm-modal dm-modal-edit">
    <form method="dialog" class="dm-shell-form">
      <div class="dm-shell-head">
        <div>
          <span class="section-kicker">HOJA Y ESTADÍSTICAS</span>
          <h2>Editar combatiente</h2>
        </div>
        <button type="button" class="dialog-close" data-close-dialog aria-label="Cerrar edición">×</button>
      </div>

      <div class="dm-shell-body">
        <div class="form-grid">
          <label class="field-label">Nombre<input id="nameInput"></label>
          <label class="field-label">Nivel<input id="levelInput" type="number" inputmode="numeric" min="1" max="20"></label>
          <label class="field-label span-2">Clase / Tipo<input id="classInput"></label>
          <label class="field-label">PG (actuales / máximos)<input id="hpInput" placeholder="53/63"></label>
          <label class="field-label">Clase de armadura (CA)<input id="acInput" type="number" inputmode="numeric" min="1"></label>
          <label class="field-label">Velocidad (m)<input id="speedInput" placeholder="10.5 m"></label>
          <label class="field-label">Mod. iniciativa<input id="initModInput" type="number" inputmode="numeric"></label>
        </div>

        <details class="dm-optional-group" id="editStatsDetails">
          <summary>Características (FUE–CAR), ataque principal y visión</summary>
          <div class="edit-stats-grid">
            <label class="field-label">FUE<input id="editStatFue" type="number" inputmode="numeric" min="1" max="30" placeholder="10"></label>
            <label class="field-label">DES<input id="editStatDes" type="number" inputmode="numeric" min="1" max="30" placeholder="10"></label>
            <label class="field-label">CON<input id="editStatCon" type="number" inputmode="numeric" min="1" max="30" placeholder="10"></label>
            <label class="field-label">INT<input id="editStatInt" type="number" inputmode="numeric" min="1" max="30" placeholder="10"></label>
            <label class="field-label">SAB<input id="editStatSab" type="number" inputmode="numeric" min="1" max="30" placeholder="10"></label>
            <label class="field-label">CAR<input id="editStatCar" type="number" inputmode="numeric" min="1" max="30" placeholder="10"></label>
          </div>
          <div class="form-grid edit-atk-grid">
            <label class="field-label">Ataque principal<input id="editAtkName" placeholder="Ej. Mordisco"></label>
            <label class="field-label">Bonif. ataque<input id="editAtkBonus" type="number" inputmode="numeric" placeholder="4"></label>
            <label class="field-label">Daño<input id="editAtkDmg" placeholder="1d6+3"></label>
            <label class="field-label">Visión osc. (m)<input id="editDarkvision" type="number" inputmode="numeric" min="0" step="1.5" placeholder="18"></label>
          </div>
        </details>

        <details class="dm-optional-group" id="editAvatarDetails">
          <summary>Retrato / Imagen del combatiente</summary>
          <label class="field-label">
            URL o ruta de imagen
            <input id="avatarUrlInput" placeholder="Pegá una URL de Nivel20 / Google o subí un archivo…">
          </label>
          <div class="n20-actions-grid">
            <button type="button" class="outline-btn" id="uploadAvatarBtn">⇧ Subir imagen local</button>
            <button type="button" class="outline-btn" id="searchGoogleEditBtn">🔍 Buscar en Google</button>
            <input type="file" id="avatarFileInput" accept="image/*" hidden>
          </div>
        </details>
      </div>

      <div class="dialog-buttons dm-shell-foot edit-dialog-footer">
        <button type="button" class="danger-btn" id="deleteCharacterBtn" title="Eliminar este personaje del encuentro">🗑 Eliminar</button>
        <div class="dialog-buttons-right">
          <button type="button" class="outline-btn" data-close-dialog>Cancelar</button>
          <button type="button" class="primary-btn" id="saveCharacter" data-primary-submit>Guardar <span>✓</span></button>
        </div>
      </div>
    </form>
  </dialog>
`;
