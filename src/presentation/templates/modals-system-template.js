export const MODALS_SYSTEM_HTML = `
  <!-- DRAWER LATERAL: FICHA COMPLETA CON PESTAÑAS -->
  <dialog id="sheetDialog" class="dm-drawer dm-drawer-sheet">
    <form method="dialog" class="dm-shell-form">
      <div class="dm-shell-head">
        <div>
          <span class="section-kicker">FICHA DE PERSONAJE · NIVEL20</span>
          <h2 id="sheetTitle">Ficha</h2>
        </div>
        <button type="button" class="dialog-close" data-close-dialog aria-label="Cerrar ficha completa">×</button>
      </div>

      <div class="dm-tabs-bar" id="sheetTabsBar" role="tablist" aria-label="Secciones de la ficha">
        <button type="button" class="dm-tab-btn active" role="tab" aria-selected="true" data-sheet-tab="summary">Resumen</button>
        <button type="button" class="dm-tab-btn" role="tab" aria-selected="false" data-sheet-tab="traits">Rasgos y Dotes</button>
        <button type="button" class="dm-tab-btn" role="tab" aria-selected="false" data-sheet-tab="combat">Armas y Conjuros</button>
        <button type="button" class="dm-tab-btn" role="tab" aria-selected="false" data-sheet-tab="gear">Equipo y Notas</button>
      </div>

      <div class="dm-shell-body">
        <div id="sheetContent" class="sheet-content"></div>
      </div>

      <div class="dialog-buttons dm-shell-foot">
        <button type="button" class="outline-btn" id="openSessionPrepFromSheetBtn">⚙ Maestrías y conjuros</button>
        <button type="button" class="outline-btn" id="exportPortraitFromSheetBtn">⇩ Exportar imagen</button>
        <button type="button" class="primary-btn" data-close-dialog>Cerrar <span>✓</span></button>
      </div>
    </form>
  </dialog>

  <!-- MODAL: PREPARACIÓN DE SESIÓN (MAESTRÍAS Y CONJUROS) -->
  <dialog id="dmSessionPrepDialog" class="dm-modal dm-modal-session-prep">
    <form method="dialog" class="dm-shell-form">
      <div class="dm-shell-head">
        <div>
          <span class="section-kicker">PREPARACIÓN DE SESIÓN</span>
          <h2 id="dmPrepTitle">Maestrías y conjuros</h2>
          <small id="dmPrepSub" class="prep-sub"></small>
        </div>
        <button type="button" class="dialog-close" data-close-dialog aria-label="Cerrar preparación de sesión">×</button>
      </div>

      <div class="dm-tabs-bar" id="dmPrepTabs" role="tablist" aria-label="Tipo de preparación">
        <button type="button" class="dm-tab-btn active" id="dmPrepTabSpells" data-prep-tab="spells" role="tab" aria-selected="true">✧ Conjuros</button>
        <button type="button" class="dm-tab-btn" id="dmPrepTabMasteries" data-prep-tab="masteries" role="tab" aria-selected="false">★ Maestrías</button>
      </div>

      <div class="dm-shell-body">
        <div id="dmPrepSpellsPane">
          <div class="prep-meta-bar">
            <span id="dmPrepSpellCount" class="prep-counter">Preparados: 0 / 0</span>
            <input type="search" id="dmPrepSpellSearch" class="prep-search" placeholder="Buscar conjuro…" aria-label="Buscar conjuro">
          </div>
          <div class="prep-level-chips" id="dmPrepSpellLevels" role="group" aria-label="Filtrar conjuros por nivel"></div>
          <div class="prep-checklist" id="dmPrepSpellsList"></div>
        </div>

        <div id="dmPrepMasteriesPane" hidden>
          <div class="prep-meta-bar">
            <span id="dmPrepMasteryCount" class="prep-counter">Activas: 0 / 0</span>
            <small class="prep-hint">Elegí las propiedades activas para esta sesión (tras descanso largo).</small>
          </div>
          <div class="prep-checklist" id="dmPrepMasteriesList"></div>
        </div>
      </div>

      <div class="dialog-buttons dm-shell-foot">
        <button type="button" class="outline-btn" data-close-dialog>Cancelar</button>
        <button type="button" class="primary-btn" id="saveDmSessionPrepBtn" data-primary-submit>Guardar sesión <span>✓</span></button>
      </div>
    </form>
  </dialog>
`;
