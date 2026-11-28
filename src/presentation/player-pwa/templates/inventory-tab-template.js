export const INVENTORY_TAB_HTML = `
      <!-- TAB 3: INVENTARIO, EQUIPO EN MANOS Y MONEDAS -->
      <section class="tab-pane" id="paneInventory" data-pane="inventory">
        <div class="block-head">
          <h2>✋ En manos (Equipado)</h2>
          <span class="block-hint">Solo lo equipado ataca</span>
        </div>
        <label class="inv-combat-rule-toggle">
          <input type="checkbox" id="invCombatSwapToggle" checked>
          <span>⚔ En combate: cambiar de arma gasta <b>Acción Adicional</b></span>
        </label>
        <div class="card-stack" id="invEquippedWeaponsList"></div>

        <div class="block-head">
          <h2>🪙 Monedas</h2>
          <span class="block-hint">Toca − / + o edita</span>
        </div>
        <div class="inv-coins-grid" id="invCoinsGrid"></div>

        <div class="block-head">
          <h2>🧪 Pociones y consumibles</h2>
          <span class="block-hint" id="invPotionsCount">0</span>
        </div>
        <div class="card-stack" id="invPotionsList"></div>

        <div class="block-head">
          <h2>🎒 Mochila y otros objetos</h2>
          <span class="block-hint" id="invItemsCount">0</span>
        </div>
        <div class="card-stack" id="invItemsList"></div>

        <form class="inv-add-form" id="invAddItemForm">
          <b>＋ Añadir objeto o poción</b>
          <div class="inv-add-row">
            <input type="text" id="invNewName" placeholder="Ej. Poción de curación, Cuerda…" required>
            <input type="number" id="invNewQty" min="1" value="1" aria-label="Cantidad">
            <select id="invNewKind" aria-label="Tipo">
              <option value="potion">🧪 Poción/Cons.</option>
              <option value="item">🎒 Objeto</option>
            </select>
          </div>
          <button type="submit" class="btn-primary" style="width:100%">Guardar en inventario</button>
        </form>
      </section>
`;
