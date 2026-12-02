export const MAP_WORKSPACE_HTML = `
          <div class="map-workspace" id="mapWorkspace">
            <aside class="map-left-panel" id="mapLeftPanel" aria-label="Jugador actual y movimientos">
              <div class="map-left-hud" id="mapCombatHud"></div>
            </aside>

            <div class="map-viewport" id="mapViewport" role="region" aria-label="Mapa táctico 2D">
              <div class="map-stage" id="mapStage">
                <div class="map-bg-box" id="mapBgBox" hidden>
                  <img id="mapBgImg" class="map-bg-img" alt="Mapa táctico 2D" draggable="false">
                  <span class="bg-resize-handle nw" data-resize-corner="nw" title="Arrastrá para escalar"></span>
                  <span class="bg-resize-handle ne" data-resize-corner="ne" title="Arrastrá para escalar"></span>
                  <span class="bg-resize-handle sw" data-resize-corner="sw" title="Arrastrá para escalar"></span>
                  <span class="bg-resize-handle se" data-resize-corner="se" title="Arrastrá para escalar"></span>
                </div>
                <div class="map-grid-overlay" id="mapGridOverlay"></div>
                <canvas class="dm-manual-fog-canvas" id="mapManualFogCanvas"></canvas>
                <svg class="map-vision-svg" id="mapVisionSvg"></svg>
                <svg class="map-walls-svg" id="mapWallsSvg"></svg>
                <svg class="map-range-svg" id="mapRangeSvg"></svg>
                <svg class="map-measure-svg" id="mapMeasureSvg" hidden>
                  <line id="mapMeasureLine" x1="0" y1="0" x2="0" y2="0"></line>
                  <circle id="mapMeasureStart" cx="0" cy="0" r="5"></circle>
                  <circle id="mapMeasureEnd" cx="0" cy="0" r="5"></circle>
                </svg>
                <div class="map-measure-badge" id="mapMeasureBadge" hidden>0 m</div>
                <div class="map-tokens-layer" id="mapTokensLayer"></div>
              </div>
              <div class="map-drag-distance" id="mapDragDistance" hidden>0 m</div>
              <div class="map-action-dock" id="mapActionDock" hidden></div>
              <div class="map-scale-bar" id="dmScaleBar" title="Escala real del mapa según el zoom actual">
                <div class="scale-bar-top">
                  <span class="scale-bar-line"></span>
                  <b class="scale-bar-label">9 m</b>
                </div>
                <small class="scale-bar-meta">6 casillas · Mapa 34×22,5 m</small>
              </div>
              <div class="map-status-legend" id="dmStatusLegend" aria-label="Referencia de íconos en el mapa" hidden></div>
              <div class="map-empty-hint" id="mapEmptyHint">
                <b>Tablero táctico 2D listo</b>
                <span>Usá «⚙ Preparar mapa» (<kbd>P</kbd>) para subir una imagen, o elegí un movimiento a la izquierda y hacé clic en un objetivo.</span>
              </div>
            </div>

            <aside class="map-right-panel" id="mapRightPanel" aria-label="Orden de turnos">
              <div class="turns-panel-head">
                <div class="turns-head-title">
                  <span class="section-kicker">TURNOS</span>
                  <strong class="turns-round-badge" id="mapTurnsRoundBadge">R1</strong>
                </div>
                <div class="turns-head-actions">
                  <button type="button" class="icon-btn mini-icon-btn" id="mapAddCombatantBtn" aria-label="Añadir enemigo" title="Añadir adversario">＋</button>
                  <button type="button" class="icon-btn mini-icon-btn" id="mapEditInitBtn" aria-label="Editar iniciativas" title="Cargar iniciativas físicas">✎</button>
                  <button type="button" class="icon-btn mini-icon-btn" id="mapSwapInitBtn" aria-label="Intercambiar iniciativas" title="Intercambiar puestos (dote Alerta)">⇄</button>
                </div>
              </div>

              <div class="dm-turns-list" id="mapTurnsList"></div>

              <div class="turns-panel-foot">
                <button type="button" class="primary-btn turns-next-btn" id="mapNextTurnBtn" title="Finalizar turno actual y avanzar al siguiente">
                  Siguiente turno <span aria-hidden="true">→</span>
                </button>
                <button type="button" class="outline-btn turns-reset-btn" id="mapRestoreTurnBtn" aria-label="Restaurar recursos del turno" title="Restaurar recursos del turno actual">↺</button>
              </div>
            </aside>
          </div>
          <footer class="basic-moves-footer" id="mapBasicMovesBar" aria-label="Movimientos disponibles del turno" hidden></footer>
        </section>
      </section>
    </main>
  </div>
`;
