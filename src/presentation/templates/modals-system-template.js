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
        <button type="button" class="outline-btn" id="exportPortraitFromSheetBtn">⇩ Exportar imagen</button>
        <button type="button" class="primary-btn" data-close-dialog>Cerrar <span>✓</span></button>
      </div>
    </form>
  </dialog>
`;
