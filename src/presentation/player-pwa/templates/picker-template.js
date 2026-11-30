export const PICKER_HTML = `
  <!-- PANTALLA 1: SELECTOR DE PERSONAJE -->
  <section class="picker-screen" id="pickerScreen" hidden>
    <header class="picker-header">
      <div class="picker-brand">
        <span class="brand-mark" aria-hidden="true">R</span>
        <div>
          <span class="kicker">D&amp;D 2024 · DADOS FÍSICOS</span>
          <h1 id="pickerCampaignName">Las Grietas de Aethelgard</h1>
        </div>
      </div>
      <button type="button" class="sync-pill" id="pickerSyncBtn" aria-label="Conectar con la mesa del DM">
        <i class="dot" aria-hidden="true"></i><span>Sin conexión</span>
      </button>
    </header>

    <p class="picker-lead">
      Elegí tu personaje para ver tus <b>acciones disponibles</b> y <b>qué dados físicos tirar</b> en tu turno. El mapa y la vida los lleva el DM.
    </p>

    <div class="picker-grid" id="pickerGrid"></div>

    <footer class="picker-foot">
      <small>Funciona sin internet. Si el DM abrió una mesa en vivo, escaneá el QR o tocá el botón de arriba para conectarte.</small>
    </footer>
  </section>
`;
