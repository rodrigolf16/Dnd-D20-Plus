export const INVENTORY_SECTIONS_HTML = `
          <details class="sheet-details" id="sheetInventoryDetails">
            <summary>
              <span>🎒 Equipo, armas y monedas</span>
              <i aria-hidden="true">▾</i>
            </summary>
            <div class="sheet-details-body">
              <div class="block-head">
                <h3>✋ En mano (Equipado)</h3>
                <span class="block-hint">Solo lo equipado ataca</span>
              </div>
              <label class="inv-combat-rule-toggle">
                <input type="checkbox" id="invCombatSwapToggle" checked>
                <span>En combate: cambiar arma gasta <b>Acción Adicional</b></span>
              </label>
              <div class="card-stack" id="invEquippedWeaponsList"></div>

              <div class="block-head">
                <h3>🪙 Monedas</h3>
                <span class="block-hint">Tocá − / + o editá</span>
              </div>
              <div class="inv-coins-grid" id="invCoinsGrid"></div>

              <div class="block-head">
                <h3>🧪 Pociones y consumibles</h3>
                <span class="block-hint" id="invPotionsCount">0</span>
              </div>
              <div class="card-stack" id="invPotionsList"></div>

              <div class="block-head">
                <h3>🎒 Mochila y otros objetos</h3>
                <span class="block-hint" id="invItemsCount">0</span>
              </div>
              <div class="card-stack" id="invItemsList"></div>

              <form class="inv-add-form" id="invAddItemForm">
                <b>＋ Añadir objeto o poción</b>
                <div class="inv-add-row">
                  <input type="text" id="invNewName" aria-label="Nombre del objeto o poción" autocomplete="off" placeholder="Ej. Poción de curación, Cuerda…" required>
                  <input type="number" id="invNewQty" min="1" value="1" inputmode="numeric" aria-label="Cantidad">
                  <select id="invNewKind" aria-label="Tipo de objeto">
                    <option value="potion">🧪 Poción/Cons.</option>
                    <option value="item">🎒 Objeto</option>
                  </select>
                </div>
                <button type="submit" class="btn-primary inv-submit-btn">Guardar en inventario</button>
              </form>
            </div>
          </details>
`;
