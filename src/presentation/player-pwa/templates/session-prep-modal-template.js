export const SESSION_PREP_MODAL_HTML = `
  <!-- MODAL: PREPARACIÓN DE SESIÓN (MAESTRÍAS Y CONJUROS) -->
  <dialog id="sessionPrepDialog" class="mobile-dialog session-prep-dialog">
    <form method="dialog" class="mob-prep-form">
      <button type="button" class="dialog-close" id="closeMobPrepBtn" aria-label="Cerrar preparación de sesión">×</button>
      <span class="kicker">PREPARACIÓN DE SESIÓN</span>
      <h2 id="mobPrepTitle">Maestrías y conjuros</h2>
      <small id="mobPrepSub" class="mob-prep-sub"></small>

      <div class="mob-prep-tabs" id="mobPrepTabs" role="tablist" aria-label="Elegir conjuros o maestrías">
        <button type="button" class="mob-prep-tab active" id="mobPrepTabSpells" role="tab" aria-selected="true">✧ Conjuros</button>
        <button type="button" class="mob-prep-tab" id="mobPrepTabMasteries" role="tab" aria-selected="false">★ Maestrías</button>
      </div>

      <div id="mobPrepSpellsPane">
        <div class="mob-prep-meta">
          <span id="mobPrepSpellCount" class="mob-prep-counter">Preparados: 0 / 0</span>
          <input type="search" id="mobPrepSpellSearch" class="mob-prep-search" placeholder="Buscar conjuro…" aria-label="Buscar conjuro">
        </div>
        <div class="mob-prep-levels" id="mobPrepSpellLevels" role="group" aria-label="Filtrar por nivel"></div>
        <div class="mob-prep-list" id="mobPrepSpellsList"></div>
      </div>

      <div id="mobPrepMasteriesPane" hidden>
        <div class="mob-prep-meta">
          <span id="mobPrepMasteryCount" class="mob-prep-counter">Activas: 0 / 0</span>
        </div>
        <div class="mob-prep-list" id="mobPrepMasteriesList"></div>
      </div>

      <div class="dialog-actions">
        <button type="button" class="btn-outline" id="cancelMobPrepBtn">Cancelar</button>
        <button type="button" class="btn-primary" id="saveMobSessionPrepBtn" data-primary-submit>✓ Guardar sesión</button>
      </div>
    </form>
  </dialog>
`;
