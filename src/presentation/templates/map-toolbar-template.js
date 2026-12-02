import { MAP_PREP_RESERVE_HTML } from './map-prep-reserve-template.js';

export const MAP_TOOLBAR_HTML = `
        <!-- VISTA MAPA TÁCTICO 2D (3 Columnas · Ventana Única 100dvh) -->
        <section class="map-view" id="mapView" hidden>
          <header class="map-top-bar" aria-label="Controles rápidos del mapa">
            <div class="map-top-group">
              <label class="dm-share-pill is-live" id="dmSharePill" title="Desactívalo para preparar el mapa en privado sin mostrarlo al TV">
                <input type="checkbox" id="mapSharePlayersToggle" checked>
                <span id="mapSharePlayersLabel">👁 TV: En vivo</span>
              </label>
              <button type="button" class="outline-btn mini-map-btn" id="openPlayerMapQuickBtn" title="Abrir o enfocar Pantalla de Jugadores (TV)">🖥 TV</button>
              <button type="button" class="outline-btn mini-map-btn" id="mapDungeonVisionBtn" aria-pressed="false" title="Modo Mazmorra: lo no recorrido es desconocido y lo ya pasado queda explorado. Desactivado: el resto del mapa y detrás de paredes queda oscurecido manteniendo visible la imagen.">🏰 Mazmorra</button>
              <button type="button" class="outline-btn mini-map-btn" id="mapLimitMoveBtn" aria-pressed="false" title="Activado: los pines solo se mueven hasta los metros disponibles del turno y descuentan movimiento. Desactivado: movimiento libre.">🔒 Limitar mov.</button>
              <button type="button" class="outline-btn mini-map-btn prep-toggle-btn" id="mapPrepToggleBtn" aria-expanded="false" aria-controls="mapPrepDrawer" title="Herramientas de preparación: imagen, cuadrícula, luz, niebla, paredes y reserva">
                ⚙ Preparar mapa <span aria-hidden="true">▾</span>
              </button>
              <div class="map-active-tool-pill" id="mapActiveToolPill" hidden>
                <span id="mapActiveToolLabel">Herramienta activa</span>
                <button type="button" class="mini-btn" id="mapExitToolBtn" title="Volver al modo normal (Esc)">Salir (Esc)</button>
              </div>
            </div>

            <div class="map-top-group map-top-right">
              <button type="button" class="outline-btn mini-map-btn" id="mapMeasureBtn" aria-label="Medir distancia en metros" title="Medir distancia entre dos puntos en metros">📏 Medir</button>
              <div class="map-zoom-cluster" role="group" aria-label="Zoom del mapa">
                <button type="button" class="icon-btn mini-icon-btn" id="mapZoomOut" aria-label="Alejar mapa" title="Alejar (−)">−</button>
                <span class="map-zoom-val" id="mapZoomLabel">100%</span>
                <button type="button" class="icon-btn mini-icon-btn" id="mapZoomIn" aria-label="Acercar mapa" title="Acercar (+)">＋</button>
                <button type="button" class="outline-btn mini-map-btn" id="mapResetViewBtn" title="Centrar y ajustar mapa (tecla 0)">Centrar</button>
              </div>
              <button type="button" class="icon-btn mini-icon-btn" id="toggleLeftDockBtn" aria-label="Mostrar u ocultar panel del personaje" aria-pressed="false" title="Plegar panel izquierdo ([)">◂</button>
              <button type="button" class="icon-btn mini-icon-btn" id="toggleRightDockBtn" aria-label="Mostrar u ocultar lista de turnos" aria-pressed="false" title="Plegar panel de turnos (])">▸</button>
            </div>
          </header>

          <div class="map-prep-drawer" id="mapPrepDrawer" role="region" aria-label="Preparación del mapa" hidden>
            <div class="prep-drawer-head">
              <div class="prep-tabs" role="tablist">
                <button type="button" class="prep-tab active" data-prep-tab="scene" role="tab" aria-selected="true">🖼 Escena y Cuadrícula</button>
                <button type="button" class="prep-tab" data-prep-tab="fog" role="tab" aria-selected="false">🌑 Luz y Niebla</button>
                <button type="button" class="prep-tab" data-prep-tab="walls" role="tab" aria-selected="false">🧱 Paredes (<span id="mapWallCount">0</span>)</button>
                <button type="button" class="prep-tab" data-prep-tab="reserve" role="tab" aria-selected="false">📦 Reserva y Pines</button>
              </div>
              <div class="prep-head-actions">
                <button type="button" class="outline-btn mini-map-btn detach-inline-btn" id="detachPrepViewBtn" data-detach-view="scene" title="Abrir esta herramienta en ventana flotante aparte">
                  <span aria-hidden="true">⧉</span> Ventana <i class="win-open-dot" hidden aria-hidden="true"></i>
                </button>
                <button type="button" class="icon-btn mini-icon-btn" id="mapPrepCloseBtn" aria-label="Cerrar preparación" title="Cerrar (Esc)">×</button>
              </div>
            </div>

            <div class="prep-pane" data-prep-pane="scene">
              <div class="map-toolbar-group">
                <button type="button" class="primary-btn mini-map-btn" id="mapUploadBtn">⇧ Subir imagen</button>
                <input type="file" id="mapBgFileInput" accept="image/*" hidden>
                <button type="button" class="outline-btn mini-map-btn" id="mapUrlBtn">🔗 URL fondo</button>
                <button type="button" class="outline-btn mini-map-btn" id="mapEditBgBtn" title="Mover o escalar imagen sobre la cuadrícula (Esc para salir)">✎ Alinear imagen</button>
                <button type="button" class="outline-btn mini-map-btn" id="mapRotateLeftBtn" aria-label="Girar mapa 90 grados izquierda" title="Girar 90° izquierda">⟲ −90°</button>
                <button type="button" class="outline-btn mini-map-btn" id="mapRotateRightBtn" aria-label="Girar mapa 90 grados derecha" title="Girar 90° derecha">⟳ +90°</button>
                <button type="button" class="outline-btn mini-map-btn" id="mapClearBgBtn" title="Quitar imagen de fondo">✕ Quitar fondo</button>
                <button type="button" class="outline-btn mini-map-btn" id="mapAddMarkerBtn">📍 Pin libre</button>
              </div>
              <div class="dm-inline-form" id="mapUrlInlineForm" hidden>
                <div class="dm-inline-form-head">
                  <span>🔗 Cargar imagen de fondo desde enlace (PNG, JPG o WebP)</span>
                  <button type="button" class="mini-link" id="mapUrlCancelBtn" aria-label="Cerrar enlace de mapa">×</button>
                </div>
                <div class="dm-inline-form-row">
                  <input id="mapBgUrlInput" type="url" placeholder="https://…/mapa-mazmorra.jpg" aria-label="Enlace directo a la imagen del mapa">
                  <button type="button" class="primary-btn mini-map-btn" id="applyMapUrlBtn">Cargar fondo ✓</button>
                </div>
              </div>
              <div class="map-toolbar-group">
                <label class="map-check"><input type="checkbox" id="mapGridToggle" checked><span>Cuadrícula</span></label>
                <label class="map-slider-label" title="Transparencia de la cuadrícula">
                  <span>Opacidad</span>
                  <input type="range" id="mapGridOpacity" min="0" max="100" step="5" value="28">
                  <strong id="mapGridOpacityVal">28%</strong>
                </label>
                <label class="map-color-label"><span>Color</span><input type="color" id="mapGridColor" value="#d2e2ae"></label>
                <label class="map-scale-input-label" title="Ancho total real del mapa en metros">
                  <span>Ancho</span>
                  <input type="number" id="mapWidthMetersInput" min="6" max="500" step="1" value="34" inputmode="numeric">
                  <small>m</small>
                </label>
                <label class="map-select-label">
                  <span>Casilla</span>
                  <select id="mapMetersPerSqSelect" aria-label="Metros por casilla">
                    <option value="1.5">1,5 m (D&amp;D)</option>
                    <option value="3">3 m</option>
                    <option value="4.5">4,5 m</option>
                    <option value="6">6 m</option>
                  </select>
                </label>
                <label class="map-slider-label" title="Tamaño visual de cada casilla en píxeles">
                  <span>Tamaño</span>
                  <input type="range" id="mapGridSize" min="14" max="110" step="1" value="56">
                </label>
                <label class="map-check" title="Ajustar pines al centro de casilla"><input type="checkbox" id="mapSnapToggle" checked><span>Imán</span></label>
                <label class="map-check" title="Descontar movimiento al arrastrar"><input type="checkbox" id="mapTrackMoveToggle" checked><span>Descontar mov.</span></label>
              </div>
              <div class="map-presets-strip">
                <div class="map-presets-head">
                  <span class="toolbar-mini-kicker">🗂 MAPAS PREPARADOS (<span id="mapPresetsCount">0/5</span>)</span>
                  <small class="map-presets-hint">Guardá imagen, escala, luz, paredes y pines para cambiar de escena en 1 clic</small>
                </div>
                <div class="map-presets-grid" id="mapPresetsGrid"></div>
              </div>
            </div>

            <div class="prep-pane" data-prep-pane="fog" hidden>
              <div class="map-toolbar-group">
                <label class="map-select-label">
                  <span>Iluminación</span>
                  <select id="mapLightingSelect" aria-label="Condición de luz ambiental">
                    <option value="day">☀ Día · Luz brillante</option>
                    <option value="dim">🌆 Penumbra · Luz tenue</option>
                    <option value="night">🌙 Noche · Oscuridad exterior</option>
                    <option value="darkness">⬛ Oscuridad total · Mazmorra</option>
                  </select>
                </label>
                <label class="map-check"><input type="checkbox" id="mapFogToggle" checked><span>Niebla TV</span></label>
                <label class="map-check"><input type="checkbox" id="mapFogMemoryToggle" checked><span>Memoria</span></label>
                <label class="map-check" title="Activado: lo no recorrido es desconocido y lo ya visitado queda explorado. Desactivado: el resto del mapa y detrás de paredes queda oscurecido pero visible."><input type="checkbox" id="mapDmDungeonToggle"><span>🏰 Modo Mazmorra</span></label>
                <label class="map-check"><input type="checkbox" id="mapShowVisionRingsToggle" checked><span>Visión PJs</span></label>
                <label class="map-check"><input type="checkbox" id="mapShowEnemyVisionToggle" checked><span>Visión enemigos</span></label>
                <button type="button" class="mini-btn" id="mapResetFogBtn" title="Volver a cubrir toda la memoria explorada">↺ Reiniciar memoria</button>
              </div>
              <div class="map-toolbar-group">
                <span class="toolbar-mini-kicker">NIEBLA MANUAL</span>
                <button type="button" class="outline-btn mini-map-btn" id="mapFogCoverBtn">🌑 Pintar niebla</button>
                <button type="button" class="outline-btn mini-map-btn" id="mapFogRevealBtn">☀ Revelar área</button>
                <label class="map-slider-label">
                  <span>Pincel</span>
                  <input type="range" id="mapFogBrushSize" min="18" max="150" step="2" value="52">
                </label>
                <button type="button" class="mini-btn" id="mapFogStrokeUndoBtn" aria-label="Deshacer último trazo de niebla" title="Deshacer último trazo">↩</button>
                <button type="button" class="mini-btn" id="mapFogStrokeClearBtn">✕ Limpiar niebla</button>
                <button type="button" class="outline-btn mini-map-btn" id="syncPlayerCameraBtn" title="Enfocar el TV en el mismo punto que estás mirando">◎ Enfocar TV</button>
                <button type="button" class="outline-btn mini-map-btn" id="fitPlayerCameraBtn" title="Encuadrar el mapa completo en el TV">⛶ Encuadrar TV</button>
                <button type="button" class="outline-btn mini-map-btn" id="togglePlayerTurnsBtn" title="Mostrar u ocultar la lista de turnos en el TV">☰ Turnos TV</button>
                <button type="button" class="primary-btn mini-map-btn" id="openPlayerMapBtn" title="Abrir Pantalla de Jugadores (TV)">🖥 Abrir TV</button>
              </div>
            </div>

            <div class="prep-pane" data-prep-pane="walls" hidden>
              <div class="map-toolbar-group">
                <span class="toolbar-mini-kicker">PAREDES (BLOQUEAN VISIÓN)</span>
                <button type="button" class="primary-btn mini-map-btn" id="mapWallAutoBtn" title="Detecta automáticamente los bordes oscuros de cuevas y mazmorras en la imagen del mapa">✨ Detectar paredes</button>
                <label class="map-slider-label" title="Sensibilidad al color oscuro para detectar paredes automáticamente">
                  <span>Umbral</span>
                  <input type="range" id="mapWallAutoThreshold" min="10" max="75" step="2" value="28">
                  <strong id="mapWallAutoThresholdVal">28</strong>
                </label>
                <button type="button" class="outline-btn mini-map-btn" id="mapWallFreehandBtn" title="Dibujo libre a mano alzada: arrastrá siguiendo la pared y se suaviza sola">✏ Pared libre</button>
                <button type="button" class="outline-btn mini-map-btn" id="mapWallDrawBtn" title="Clic a clic para trazar paredes rectas conectadas">🧱 Recta</button>
                <button type="button" class="outline-btn mini-map-btn" id="mapWallCurveBtn" title="Curva estilo Paint: elegí inicio y fin, y luego doblá la curva">〰 Curva</button>
                <button type="button" class="outline-btn mini-map-btn" id="mapWallEraseBtn">🧹 Borrar</button>
                <label class="map-check" title="Une automáticamente cada esquina con puntos cercanos para evitar rayos de luz"><input type="checkbox" id="mapWallSnapToggle" checked><span>🧲 Unir puntos</span></label>
                <button type="button" class="mini-btn" id="mapWallWeldBtn" title="Suelda automáticamente puntos cercanos en paredes ya dibujadas">🔗 Soldar huecos</button>
                <button type="button" class="mini-btn" id="mapWallUndoBtn" aria-label="Deshacer última pared" title="Deshacer última pared, curva o detección">↩ Deshacer</button>
                <button type="button" class="mini-btn" id="mapWallClearBtn">✕ Borrar todas</button>
              </div>
            </div>

            <div class="prep-pane" data-prep-pane="reserve" hidden>
              ${MAP_PREP_RESERVE_HTML}
            </div>
          </div>

          <div class="map-toolbar map-bg-edit-bar" id="mapBgEditBar" hidden>
            <div class="map-toolbar-group">
              <span class="bg-edit-hint">✎ Arrastrá la imagen o las esquinas doradas para alinear con la cuadrícula</span>
            </div>
            <div class="map-toolbar-group">
              <button type="button" class="icon-btn mini-icon-btn" id="mapBgScaleDownBtn" aria-label="Reducir escala de imagen" title="Reducir escala">−</button>
              <label class="map-slider-label">
                <span>Escala</span>
                <input type="range" id="mapBgScaleSlider" min="20" max="300" step="2" value="100">
                <strong id="mapBgScaleLabel">100%</strong>
              </label>
              <button type="button" class="icon-btn mini-icon-btn" id="mapBgScaleUpBtn" aria-label="Aumentar escala de imagen" title="Aumentar escala">＋</button>
              <button type="button" class="outline-btn mini-map-btn" id="mapBgResetTransformBtn">↺ 100%</button>
              <button type="button" class="primary-btn mini-map-btn" id="mapBgDoneEditBtn">✓ Listo</button>
            </div>
          </div>
`;
