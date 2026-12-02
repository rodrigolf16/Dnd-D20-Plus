export const SHELL_HTML = `
  <div class="app-shell">
    <button type="button" class="sidebar-fab" id="sidebarToggleBtn" aria-label="Abrir menú DM" aria-expanded="false" aria-controls="dmSidebar" title="Menú DM (tecla M)">
      <span aria-hidden="true">☰</span>
      <i class="live-dot" id="liveDot" aria-hidden="true"></i>
    </button>
    <div class="sidebar-backdrop" id="sidebarBackdrop" hidden></div>
    <aside class="sidebar" id="dmSidebar" aria-label="Menú principal DM" aria-hidden="true">
      <div class="sidebar-head">
        <a class="brand" href="#top" id="brandHome">
          <span class="brand-mark" aria-hidden="true">R</span>
          <span>ronda dm<small>MESA DM · D&amp;D 2024</small></span>
        </a>
        <button type="button" class="sidebar-close-btn" id="sidebarCloseBtn" aria-label="Cerrar menú" title="Cerrar menú (Esc)">×</button>
      </div>

      <div class="sidebar-scroll">
        <label class="sidebar-mode-toggle" title="Activá esta casilla para usar ataques, conjuros y dados del DM. Destildada deja el mapa táctico básico (vida, efectos y contador de espacios).">
          <input type="checkbox" id="combatAssistToggle">
          <span>
            <b>⚔ Combate completo</b>
            <small>Ataques, conjuros y dados DM</small>
          </span>
        </label>

        <div class="nav-label">VISTAS</div>
        <button type="button" class="nav-item active" id="mapNav" aria-current="page" title="Mapa Táctico y combate (tecla 1)">
          <span aria-hidden="true">🗺</span> <span class="nav-text">Mapa Táctico</span> <kbd>1</kbd>
        </button>
        <button type="button" class="nav-item" id="encounterNav" title="Vista de encuentro y registro (tecla 2)">
          <span aria-hidden="true">⚔</span> <span class="nav-text">Encuentro</span> <kbd>2</kbd>
        </button>

        <div class="nav-label">2 PANTALLAS Y MESA</div>
        <button type="button" class="nav-item nav-highlight" id="launchDualScreenBtn" title="Abrir Mapa DM y Mapa TV limpio en 2 pantallas">
          <span aria-hidden="true">🖥</span> <span class="nav-text">Mesa 2 Pantallas</span>
        </button>
        <button type="button" class="nav-item" id="openTvFromSidebarBtn" title="Abrir o enfocar Mapa Jugadores para el TV">
          <span aria-hidden="true">📺</span> <span class="nav-text">Mapa TV Jugadores</span>
        </button>
        <button type="button" class="nav-item mobile-sync-pill" id="mobileSyncTopBtn" title="Conectar celulares de jugadores (QR y código en vivo)">
          <span aria-hidden="true">📱</span> <span class="nav-text">Celulares</span>
        </button>
        <details class="sidebar-split-group" id="sidebarSplitGroup">
          <summary class="nav-item sidebar-split-summary">
            <span aria-hidden="true">⧉</span> <span class="nav-text">Dividir ventanas</span>
          </summary>
          <div class="sidebar-split-list">
            <button type="button" class="nav-item sidebar-sub-item" data-detach-view="compendium" title="Abrir Compendio en ventana independiente">
              <span aria-hidden="true">📖</span> <span class="nav-text">Compendio</span> <i class="win-open-dot" hidden aria-hidden="true"></i>
            </button>
            <button type="button" class="nav-item sidebar-sub-item" data-detach-view="dice-log" title="Abrir Dados físicos y Registro en ventana independiente">
              <span aria-hidden="true">🎲</span> <span class="nav-text">Dados y Registro</span> <i class="win-open-dot" hidden aria-hidden="true"></i>
            </button>
            <button type="button" class="nav-item sidebar-sub-item" data-detach-view="scene" title="Abrir Estudio de Escena (fondo, luz, niebla, paredes) en ventana aparte">
              <span aria-hidden="true">🎬</span> <span class="nav-text">Estudio de Escena</span> <i class="win-open-dot" hidden aria-hidden="true"></i>
            </button>
            <button type="button" class="nav-item sidebar-sub-item" data-detach-view="reserve" title="Abrir Reserva y Pines en ventana independiente">
              <span aria-hidden="true">📦</span> <span class="nav-text">Reserva y Pines</span> <i class="win-open-dot" hidden aria-hidden="true"></i>
            </button>
            <button type="button" class="nav-item sidebar-sub-item" id="detachEncounterBtn" data-detach-view="encounter" title="Abrir vista de combate en ventana flotante aparte">
              <span aria-hidden="true">⚔</span> <span class="nav-text">Combate flotante</span> <i class="win-open-dot" hidden aria-hidden="true"></i>
            </button>
          </div>
        </details>

        <div class="nav-label">HERRAMIENTAS</div>
        <button type="button" class="nav-item" id="charactersNav" title="Importar o editar personajes">
          <span aria-hidden="true">♙</span> <span class="nav-text">Personajes</span>
        </button>
        <button type="button" class="nav-item n20-pill" id="syncNivel20TabBtn" hidden title="Leer y actualizar personaje abierto en Nivel20">
          <span aria-hidden="true">⟳</span> <span class="nav-text">Sincronizar Nivel20</span>
        </button>
        <button type="button" class="nav-item" id="nivel20Nav" title="Enlace rápido a campaña en Nivel20">
          <span aria-hidden="true">⇶</span> <span class="nav-text">Nivel20</span> <span class="nav-dot" aria-hidden="true"></span>
        </button>
        <button type="button" class="nav-item" id="manualsNav" title="Manuales y contenido JSON">
          <span aria-hidden="true">▤</span> <span class="nav-text">Manuales</span>
        </button>
        <button type="button" class="nav-item" id="shareBtn" title="Copiar orden de iniciativa y estado">
          <span aria-hidden="true">↗</span> <span class="nav-text">Copiar iniciativa</span>
        </button>
        <button type="button" class="nav-item" id="resetRoundsBtn" title="Volver a Ronda 1 desde el primer turno (mantiene mapa, paredes, vida y enemigos)">
          <span aria-hidden="true">↺</span> <span class="nav-text">Reiniciar rondas</span>
        </button>
        <button type="button" class="nav-item" id="finishBtn" title="Pausar o reanudar el encuentro">
          <span aria-hidden="true">Ⅱ</span> <span class="nav-text">Pausar encuentro</span>
        </button>
        <button type="button" class="nav-item" id="helpBtn" title="Guía rápida">
          <span aria-hidden="true">?</span> <span class="nav-text">Guía rápida</span>
        </button>
      </div>

      <div class="sidebar-bottom">
        <button type="button" class="campaign" id="campaignBtn" title="Ajustes de campaña, exportar y reinicio">
          <div class="campaign-icon" aria-hidden="true">✧</div>
          <div>
            <small>CAMPAÑA · AJUSTES</small>
            <b id="campaignSidebarName">Las Grietas de Aethelgard</b>
          </div>
          <span aria-hidden="true">⚙</span>
        </button>
      </div>
    </aside>

    <main class="main" id="top">
      <section class="content">
        <header class="detached-header" id="detachedHeader" aria-label="Ventana auxiliar DM" hidden>
          <div class="detached-head-row">
            <strong class="detached-title" id="detachedTitle">Ronda DM</strong>
            <span class="detached-turn-pill" id="detachedTurnPill">R1</span>
            <button type="button" class="outline-btn mini-map-btn detached-map-btn" id="detachedFocusMapBtn" title="Volver y enfocar la ventana principal del Mapa DM">
              <span aria-hidden="true">🗺</span> Mapa
            </button>
          </div>
          <nav class="detached-companion-tabs" id="detachedCompanionTabs" role="tablist" aria-label="Herramientas de barra compañera" hidden>
            <button type="button" class="detached-comp-tab active" role="tab" aria-selected="true" data-companion-tab="dice-log">🎲 Dados+Log</button>
            <button type="button" class="detached-comp-tab" role="tab" aria-selected="false" data-companion-tab="compendium">📖 Compendio</button>
            <button type="button" class="detached-comp-tab" role="tab" aria-selected="false" data-companion-tab="reserve">📦 Reserva</button>
            <button type="button" class="detached-comp-tab" role="tab" aria-selected="false" data-companion-tab="turn">⚔ Turno</button>
          </nav>
        </header>

        <header class="page-heading enc-top-bar" aria-label="Resumen del encuentro">
          <div class="enc-top-bar-info">
            <div class="eyebrow">
              <span class="live-dot" id="headingLiveDot" aria-hidden="true"></span>
              <span id="encounterStatusLabel">ENCUENTRO EN CURSO</span>
              <span class="sep" aria-hidden="true">·</span>
              <span id="eyebrowRound">RONDA 1</span>
            </div>
            <h1 id="campaignTitle">Las Grietas de Aethelgard</h1>
            <span class="enc-compact-summary" id="encCompactActorSummary" aria-live="polite"></span>
          </div>
          <div class="enc-top-bar-actions">
            <button type="button" class="outline-btn enc-top-btn" id="encBackToMapBtn" title="Volver al Mapa Táctico (tecla 1)">
              <span aria-hidden="true">🗺</span> Mapa
            </button>
            <button type="button" class="outline-btn enc-top-btn" id="encDetachBtn" title="Abrir esta vista de combate en ventana flotante aparte">
              <span aria-hidden="true">⧉</span> Ventana
            </button>
          </div>
        </header>

        <div class="initiative-strip">
          <div class="strip-title">
            ORDEN DE INICIATIVA
            <span id="roundLabel">RONDA 1</span>
          </div>
          <div class="initiative-list" id="initiativeList"></div>
          <div class="initiative-controls">
            <button type="button" class="add-combatant" id="addCombatant" aria-label="Añadir adversario" title="Añadir adversario">＋</button>
            <button type="button" class="roll-initiative" id="editInitiativeBtn" title="Cargar iniciativas físicas manualmente y ordenar de mayor a menor">✎ Iniciativas</button>
            <button type="button" class="roll-initiative" id="swapInitiativeBtn" title="Intercambiar lugar entre dos combatientes (dote Alerta)">⇄ Intercambiar</button>
            <button type="button" class="next-turn" id="nextTurn" title="Avanzar al siguiente combatiente en iniciativa">Siguiente turno <span>→</span></button>
          </div>
        </div>

        <div class="swap-banner" id="swapBanner" hidden>
          <div>
            <b>⇄ Modo intercambio de iniciativa (dote Alerta)</b>
            <span id="swapBannerText">Haz clic en el primer combatiente en la barra de iniciativa y luego en el segundo para intercambiar sus puestos.</span>
          </div>
          <button type="button" class="outline-btn" id="cancelSwapBtn">Cancelar</button>
        </div>

        <div class="inspect-banner" id="inspectBanner" hidden>
          <div class="inspect-banner-text">
            <b>Modo inspección</b>
            <span id="inspectBannerDetail">Estás viendo otra ficha sin cambiar el orden de iniciativa. Puedes registrar su Reacción o ajustar sus PG.</span>
          </div>
          <div class="inspect-banner-actions">
            <button type="button" class="outline-btn" id="returnToActiveTurn">Volver al turno actual</button>
            <button type="button" class="primary-btn" id="setAsActiveTurn">Pasar turno aquí</button>
          </div>
        </div>

        <div class="mobile-action-banner" id="mobileActionBanner" hidden>
          <div class="mobile-action-banner-text">
            <b id="mobileActionBannerTitle">📱 Jugador eligió un movimiento</b>
            <span id="mobileActionBannerDetail">Toca «Anotar resultado» para cargar lo que sacó en los dados físicos.</span>
          </div>
          <div class="mobile-action-banner-actions">
            <button type="button" class="primary-btn" id="mobileActionOpenBtn">🎲 Anotar resultado</button>
            <button type="button" class="outline-btn" id="mobileActionDismissBtn">Descartar</button>
          </div>
        </div>
`;
