export const SHELL_HEADER_HTML = `
  <!-- PANTALLA 2: GUÍA DEL JUGADOR -->
  <div class="player-shell" id="playerShell" hidden>
    <!-- HEADER COMPACTO -->
    <header class="top-bar">
      <button type="button" class="char-switcher" id="switchCharBtn" aria-label="Cambiar personaje">
        <div class="mini-avatar" id="topAvatarBox">
          <img id="topAvatarImg" width="36" height="36" alt="" hidden>
          <span id="topAvatarFallback" aria-hidden="true">K</span>
        </div>
        <div class="char-id">
          <h1 id="topCharName">Khael</h1>
          <small id="topCharSub">Explorador 5 · Nv. 5</small>
        </div>
        <span class="switch-caret" aria-hidden="true">⇄</span>
      </button>

      <button type="button" class="sync-pill" id="liveSyncBtn" aria-label="Estado de conexión con el DM">
        <i class="dot" aria-hidden="true"></i><span id="liveSyncLabel">Sin conexión</span>
      </button>
    </header>

    <!-- BANNER COMPACTO DE TURNO ACTIVO -->
    <div class="turn-banner" id="turnBanner" aria-live="polite" hidden>
      <span class="turn-banner-badge" id="turnBannerBadge">RONDA 1</span>
      <b id="turnBannerTitle">⚔ ¡Es tu turno!</b>
      <small id="turnBannerSub" hidden></small>
    </div>

    <!-- ALERTA EN VIVO: TIRADA DE SALVACIÓN PEDIDA POR EL DM -->
    <section class="mob-save-alert" id="mobileSaveAlert" role="status" aria-live="assertive" hidden></section>

    <!-- RESUMEN VITAL COMPACTO + RECURSOS DEL TURNO -->
    <section class="vitals-panel" aria-label="Vida y recursos del turno">
      <div class="hp-inline-bar">
        <span class="hp-inline-lbl">PG</span>
        <div class="hp-track"><div class="hp-fill" id="pHpBar" style="width: 84%"></div></div>
        <b id="pHpText">53 <small>/ 63</small></b>
      </div>

      <div class="status-pills" id="pConditionPills" hidden></div>

      <div class="resources-bar" id="resourcesBar">
        <button type="button" class="res-chip" data-res="action" id="resAction">
          <span>Acción</span><i class="res-mark" aria-hidden="true">✓</i>
        </button>
        <button type="button" class="res-chip" data-res="bonus" id="resBonus">
          <span>Adicional</span><i class="res-mark" aria-hidden="true">✓</i>
        </button>
        <button type="button" class="res-chip" data-res="movement" id="resMovement">
          <span id="resMoveLabel">10,5 m</span><i class="res-mark" aria-hidden="true">✓</i>
        </button>
        <button type="button" class="res-chip" data-res="reaction" id="resReaction">
          <span>Reacción</span><i class="res-mark" aria-hidden="true">✓</i>
        </button>
        <button type="button" class="res-reset" id="resetLocalTurnBtn" aria-label="Restaurar recursos para un nuevo turno" title="Restaurar recursos">↻</button>
      </div>
    </section>

    <!-- CONTENIDO PRINCIPAL POR PESTAÑAS -->
    <main class="tab-content" id="tabContent">
`;
