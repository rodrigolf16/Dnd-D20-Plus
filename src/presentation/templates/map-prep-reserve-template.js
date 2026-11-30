export const MAP_PREP_RESERVE_HTML = `
              <div class="detached-subtabs" id="detachedReserveSubTabs" role="tablist" aria-label="Secciones de reserva y pines">
                <button type="button" class="detached-subtab active" role="tab" aria-selected="true" data-reserve-sub="reserve">📦 Reserva</button>
                <button type="button" class="detached-subtab" role="tab" aria-selected="false" data-reserve-sub="roster">👁 Pines y Visión</button>
                <button type="button" class="detached-subtab" role="tab" aria-selected="false" data-reserve-sub="markers">📍 Pines libres</button>
              </div>
              <div class="prep-reserve-grid" id="mapPrepReserveGrid" data-reserve-sub="reserve">
                <div class="prep-subcard reserve-card" id="mapReserveCard" data-reserve-pane="reserve">
                  <div class="side-card-head">
                    <div>
                      <span class="section-kicker">SOLO DM · ＋ AL MAPA O ARRASTRA</span>
                      <h3>Reserva <span class="reserve-count-badge" id="mapReserveCount">0</span></h3>
                    </div>
                    <div class="card-head-tools">
                      <button type="button" class="icon-btn mini-icon-btn detach-mini-btn" id="detachReserveBtn" data-detach-view="reserve" aria-label="Abrir Reserva en ventana aparte" title="Abrir Reserva en ventana aparte">⧉<i class="win-open-dot" hidden aria-hidden="true"></i></button>
                      <button type="button" class="more-btn" id="mapAddEnemySideBtn" aria-label="Añadir enemigos a la reserva" title="Añadir uno o varios enemigos a la reserva">＋</button>
                    </div>
                  </div>
                  <label class="reserve-reveal-toggle">
                    <input type="checkbox" id="mapRevealOnDropCheck" checked>
                    <span>Revelar a jugadores al ubicar</span>
                  </label>
                  <div class="map-reserve-list" id="mapReserveList"></div>
                </div>

                <div class="prep-subcard" data-reserve-pane="roster">
                  <div class="side-card-head">
                    <div>
                      <span class="section-kicker">FIGURAS EN EL MAPA</span>
                      <h3>Pines y Visión</h3>
                    </div>
                    <button type="button" class="mini-link" id="mapResetPinsBtn" title="Reordenar los pines ubicados en el mapa">Alinear</button>
                  </div>
                  <div class="map-roster-list" id="mapRosterList"></div>
                </div>

                <div class="prep-subcard" data-reserve-pane="markers">
                  <div class="side-card-head">
                    <div>
                      <span class="section-kicker">MARCADORES DEL DM</span>
                      <h3>Pines libres</h3>
                    </div>
                    <button type="button" class="more-btn" id="mapAddMarkerSideBtn" aria-label="Nuevo pin libre" title="Nuevo pin libre">＋</button>
                  </div>
                  <div class="dm-inline-form" id="mapMarkerInlineForm" hidden>
                    <div class="dm-inline-form-head">
                      <span>📍 Nuevo pin en el mapa</span>
                      <button type="button" class="mini-link" id="mapMarkerCancelBtn" aria-label="Cancelar nuevo pin">×</button>
                    </div>
                    <div class="dm-inline-form-row">
                      <input id="markerLabelInput" placeholder="Ej. Trampa, Cofre, Fogata, PNJ…" aria-label="Etiqueta del pin">
                    </div>
                    <div class="marker-chip-strip" id="markerIconChips" role="group" aria-label="Ícono del pin">
                      <button type="button" class="marker-icon-chip active" data-marker-icon="📍" aria-label="Pin">📍</button>
                      <button type="button" class="marker-icon-chip" data-marker-icon="⚠" aria-label="Trampa o peligro">⚠</button>
                      <button type="button" class="marker-icon-chip" data-marker-icon="💎" aria-label="Tesoro o cofre">💎</button>
                      <button type="button" class="marker-icon-chip" data-marker-icon="🚪" aria-label="Puerta o entrada">🚪</button>
                      <button type="button" class="marker-icon-chip" data-marker-icon="🔥" aria-label="Fuego o luz">🔥</button>
                      <button type="button" class="marker-icon-chip" data-marker-icon="✧" aria-label="Zona de conjuro">✧</button>
                      <button type="button" class="marker-icon-chip" data-marker-icon="☠" aria-label="Calavera">☠</button>
                      <button type="button" class="marker-icon-chip" data-marker-icon="⚑" aria-label="Objetivo">⚑</button>
                    </div>
                    <div class="dm-inline-form-row">
                      <div class="marker-chip-strip" id="markerColorChips" role="group" aria-label="Color del pin">
                        <button type="button" class="marker-color-chip active" data-marker-color="#d3b878" style="background:#d3b878" aria-label="Dorado"></button>
                        <button type="button" class="marker-color-chip" data-marker-color="#df8d7f" style="background:#df8d7f" aria-label="Rojo"></button>
                        <button type="button" class="marker-color-chip" data-marker-color="#bad28b" style="background:#bad28b" aria-label="Verde"></button>
                        <button type="button" class="marker-color-chip" data-marker-color="#88b8cc" style="background:#88b8cc" aria-label="Azul"></button>
                        <button type="button" class="marker-color-chip" data-marker-color="#c49be0" style="background:#c49be0" aria-label="Violeta"></button>
                      </div>
                      <label class="map-check"><input type="checkbox" id="markerDmOnlyCheck"><span>Solo DM</span></label>
                    </div>
                    <input type="hidden" id="markerIconSelect" value="📍">
                    <input type="hidden" id="markerColorSelect" value="#d3b878">
                    <div class="dm-inline-form-actions">
                      <button type="button" class="primary-btn mini-map-btn" id="saveMapMarkerBtn">Colocar pin ＋</button>
                    </div>
                  </div>
                  <div class="map-markers-list" id="mapMarkersList"></div>
                </div>
              </div>
`;
