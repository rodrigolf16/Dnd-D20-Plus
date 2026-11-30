export const MODALS_COMBAT_HTML = `
  <!-- POPOVER FLOTANTE: AJUSTE RÁPIDO DE PG -->
  <dialog id="hpDialog" class="dm-popover dm-hp-popover">
    <form method="dialog" class="dm-shell-form">
      <div class="dm-shell-head">
        <div>
          <span class="section-kicker">PUNTOS DE GOLPE</span>
          <h2 id="hpDialogTitle">Ajustar PG</h2>
        </div>
        <button type="button" class="dialog-close" data-close-dialog aria-label="Cerrar ajuste de PG">×</button>
      </div>

      <div class="dm-shell-body">
        <div class="hp-mode-chips" id="hpModeChips" role="group" aria-label="Tipo de ajuste de PG">
          <button type="button" class="hp-mode-chip active" data-hp-mode="damage">− Daño</button>
          <button type="button" class="hp-mode-chip" data-hp-mode="heal">＋ Curar</button>
          <button type="button" class="hp-mode-chip" data-hp-mode="set">＝ Fijar PG</button>
        </div>

        <select id="hpDeltaType" aria-label="Tipo de ajuste de PG" hidden>
          <option value="damage">Daño (restar PG)</option>
          <option value="heal">Curación (sumar PG)</option>
          <option value="set">Establecer PG exactos</option>
        </select>

        <div class="hp-quick-row" id="hpQuickAmounts">
          <button type="button" class="mini-btn" data-hp-amt="5" aria-label="Cargar 5 puntos de golpe">5</button>
          <button type="button" class="mini-btn" data-hp-amt="10" aria-label="Cargar 10 puntos de golpe">10</button>
          <button type="button" class="mini-btn" data-hp-amt="15" aria-label="Cargar 15 puntos de golpe">15</button>
          <button type="button" class="mini-btn" data-hp-amt="20" aria-label="Cargar 20 puntos de golpe">20</button>
        </div>

        <label class="field-label">
          Cantidad
          <input id="hpDeltaInput" type="number" inputmode="numeric" min="0" value="5">
        </label>

        <label class="field-label">
          Motivo (opcional)
          <input id="hpDeltaReason" placeholder="Ej. Bola de fuego, Curar heridas…">
        </label>
        <p id="hpDialogDesc">Si tiene Concentración activa, se calculará la CD de Constitución automáticamente.</p>
      </div>

      <div class="dialog-buttons dm-shell-foot">
        <button type="button" class="outline-btn" data-close-dialog>Cancelar</button>
        <button type="button" class="primary-btn" id="applyHpDelta" data-primary-submit>Aplicar <span>✓</span></button>
      </div>
    </form>
  </dialog>

  <!-- POPOVER FLOTANTE: MOVIMIENTO DEL TURNO -->
  <dialog id="movementDialog" class="dm-popover dm-move-popover">
    <form method="dialog" class="dm-shell-form">
      <div class="dm-shell-head">
        <div>
          <span class="section-kicker">MOVIMIENTO DEL TURNO</span>
          <h2>Registrar desplazamiento</h2>
        </div>
        <button type="button" class="dialog-close" data-close-dialog aria-label="Cerrar desplazamiento">×</button>
      </div>

      <div class="dm-shell-body">
        <p id="movementDesc">Anotá cuántos metros se movió el personaje para descontar del turno.</p>
        <div class="quick-dist-row">
          <button type="button" class="mini-btn" data-dist="1.5" aria-label="Mover 1,5 metros">1,5 m</button>
          <button type="button" class="mini-btn" data-dist="3" aria-label="Mover 3 metros">3 m</button>
          <button type="button" class="mini-btn" data-dist="4.5" aria-label="Mover 4,5 metros">4,5 m</button>
          <button type="button" class="mini-btn" data-dist="9" aria-label="Mover 9 metros">9 m</button>
          <button type="button" class="mini-btn" id="moveAllBtn">Todo</button>
        </div>
        <label class="field-label">
          Distancia recorrida (m)
          <input id="movementInput" type="number" inputmode="decimal" min="0" step="0.5" value="3">
        </label>
        <label class="field-label">
          Nota de posición (opcional)
          <input id="positionInput" placeholder="Hacia la puerta, junto a la columna…">
        </label>
      </div>

      <div class="dialog-buttons dm-shell-foot">
        <button type="button" class="outline-btn" id="resetMovementBtn">Restaurar</button>
        <button type="button" class="outline-btn" data-close-dialog>Cancelar</button>
        <button type="button" class="primary-btn" id="saveMovement" data-primary-submit>Registrar <span>→</span></button>
      </div>
    </form>
  </dialog>

  <!-- MODAL: CARGA MANUAL DE INICIATIVAS -->
  <dialog id="initiativeDialog" class="dm-modal dm-modal-init">
    <form method="dialog" class="dm-shell-form">
      <div class="dm-shell-head">
        <div>
          <span class="section-kicker">ORDEN DE COMBATE</span>
          <h2>Cargar iniciativas físicas</h2>
        </div>
        <button type="button" class="dialog-close" data-close-dialog aria-label="Cerrar editor de iniciativas">×</button>
      </div>

      <div class="dm-shell-body">
        <p>Anota el total de iniciativa de cada combatiente (Enter salta al siguiente). Usa ↑/↓ para reordenar a mano (ej. dote Alerta).</p>
        <div class="init-edit-list" id="initEditList"></div>
      </div>

      <div class="dialog-buttons dm-shell-foot">
        <button type="button" class="outline-btn" data-close-dialog>Cancelar</button>
        <button type="button" class="outline-btn" id="saveManualInitOrder" title="Guarda los números respetando tu orden manual de ↑/↓">Guardar orden</button>
        <button type="button" class="primary-btn" id="saveAllInitiatives" data-primary-submit>Ordenar mayor → menor <span>✓</span></button>
      </div>
    </form>
  </dialog>
`;
