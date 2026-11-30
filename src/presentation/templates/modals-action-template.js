export const MODALS_ACTION_HTML = `
  <div class="toast" id="toast" role="status" aria-live="polite"></div>

  <!-- BARRA FLOTANTE NO BLOQUEANTE: ADVERSARIO EN 0 PG -->
  <div class="enemy-defeated-bar" id="enemyDefeatedBar" role="status" aria-live="polite" hidden>
    <div class="enemy-defeated-info">
      <span aria-hidden="true">☠</span>
      <span id="enemyDefeatedMsg">El adversario llegó a 0 PG.</span>
    </div>
    <div class="enemy-defeated-actions">
      <button type="button" class="outline-btn" id="enemyKeepDownedBtn">Dejar caído</button>
      <button type="button" class="outline-btn" id="enemyMoveToReserveBtn">Quitar del mapa</button>
      <button type="button" class="danger-btn" id="enemyRemoveEncounterBtn">Eliminar</button>
      <button type="button" class="mini-link" id="enemyDefeatedCloseBtn" aria-label="Cerrar aviso">×</button>
    </div>
  </div>

  <!-- DRAWER LATERAL: REGISTRAR ATAQUE / CONJURO / ACCIÓN CON DADOS FÍSICOS -->
  <dialog id="actionDialog" class="dm-drawer dm-drawer-action">
    <form method="dialog" class="dm-shell-form">
      <div class="dm-shell-head">
        <div>
          <span class="section-kicker" id="dialogKicker">REGISTRAR ACTIVIDAD</span>
          <h2 id="dialogTitle">Ataque</h2>
        </div>
        <button type="button" class="dialog-close" data-close-dialog aria-label="Cerrar panel de acción">×</button>
      </div>

      <div class="dm-shell-body">
        <p id="dialogDesc">Elegí arma y objetivo, tirá los dados físicos en la mesa y anotá los resultados acá.</p>

        <label class="field-label" id="weaponField">
          Arma
          <select id="weaponSelect"></select>
        </label>

        <label class="field-label" id="targetField">
          Objetivo
          <select id="targetSelect"></select>
        </label>

        <div class="roll-mode-row" id="rollModeField" hidden>
          <span class="field-caption">Condición de tirada d20</span>
          <div class="segmented" id="rollModeGroup">
            <button type="button" data-roll-mode="normal" class="active">Normal (1×d20)</button>
            <button type="button" data-roll-mode="advantage">Ventaja (2×d20)</button>
            <button type="button" data-roll-mode="disadvantage">Desventaja (2×d20)</button>
          </div>
        </div>

        <label class="field-label" id="spellSlotField" hidden>
          Espacio de conjuro / opción
          <select id="spellSlotSelect"></select>
        </label>

        <label class="dread-toggle" id="recklessToggle" hidden>
          <input type="checkbox" id="recklessAttack">
          <span>
            <b>Ataque temerario</b>
            <small>Ventaja en ataques cuerpo a cuerpo con Fuerza este turno; los enemigos tendrán ventaja contra él.</small>
          </span>
        </label>

        <label class="dread-toggle" id="rageDamageToggle" hidden>
          <input type="checkbox" id="rageDamageCheck">
          <span>
            <b>Furia activa (+2 daño)</b>
            <small>Bonificador de daño por Furia en ataques cuerpo a cuerpo con Fuerza.</small>
          </span>
        </label>

        <label class="dread-toggle" id="frenzyToggle" hidden>
          <input type="checkbox" id="frenzyCheck">
          <span>
            <b>Frenesí (+2d6 daño · 1/turno)</b>
            <small>En Furia + Ataque temerario, su primer impacto del turno suma +2d6.</small>
          </span>
        </label>

        <label class="dread-toggle" id="dreadToggle" hidden>
          <input type="checkbox" id="dreadDamage">
          <span>
            <b>Emboscador pavoroso (+2d6 psíquico · 1/turno)</b>
            <small>+2d6 psíquico · usos restantes</small>
          </span>
        </label>

        <label class="dread-toggle" id="sneakToggle" hidden>
          <input type="checkbox" id="sneakDamage">
          <span>
            <b>Ataque furtivo (+3d6 · 1/turno)</b>
            <small>Con arma sutil o a distancia si tiene ventaja o un aliado a 1,5 m.</small>
          </span>
        </label>

        <label class="dread-toggle" id="critToggle" hidden>
          <input type="checkbox" id="critDamageCheck">
          <span>
            <b>Impacto crítico (×2 dados físicos)</b>
            <small>Se marca si sacó 20 natural en el d20; duplica todos los dados de daño.</small>
          </span>
        </label>

        <div class="n20-cards-stack" id="physicalActionCards" hidden>
          <div class="n20-roll-card vertical" id="physicalAttackCard" hidden>
            <div class="n20-card-top">
              <div>
                <small id="n20AttackLabel">DADOS FÍSICOS DE ATAQUE</small>
                <div class="dice-qty-line">
                  <code id="n20AttackFormula">1d20+8</code>
                  <span class="qty-pill" id="n20AttackQty">1 dado físico</span>
                </div>
                <span class="n20-card-sub" id="n20AttackSub">Tira 1×d20 y suma +8</span>
              </div>
              <button type="button" class="copy-clip-btn" id="copyAttackFormulaBtn" aria-label="Copiar fórmula de ataque" title="Copiar fórmula">📋</button>
            </div>
            <div class="physical-inline-input">
              <label for="physicalAtkInput" id="physicalAtkInputLabel">Anota el resultado del d20 físico (1–20):</label>
              <input id="physicalAtkInput" type="number" inputmode="numeric" min="1" max="20" placeholder="Ej. 14…">
              <span class="hit-verdict" id="attackVerdictBadge">Sin anotar</span>
            </div>
          </div>

          <div class="n20-roll-card accent vertical" id="physicalDamageCard" hidden>
            <div class="n20-card-top">
              <div>
                <small id="n20DamageLabel">DADOS FÍSICOS DE DAÑO</small>
                <div class="dice-qty-line">
                  <code id="n20DamageFormula">2d6+1d4+5</code>
                  <span class="qty-pill" id="n20DamageQty">3 dados físicos</span>
                </div>
                <span class="n20-card-sub" id="n20DamageSub">Desglose de dados físicos a tirar</span>
              </div>
              <button type="button" class="copy-clip-btn" id="copyDamageFormulaBtn" aria-label="Copiar fórmula de daño" title="Copiar fórmula">📋</button>
            </div>
            <div class="physical-inline-input">
              <label for="physicalDmgInput" id="physicalDmgInputLabel">Anota el total obtenido (con modificador incluido):</label>
              <input id="physicalDmgInput" type="number" inputmode="numeric" min="0" placeholder="Ej. 16…">
            </div>
          </div>
        </div>
      </div>

      <div class="dialog-buttons dm-shell-foot">
        <button type="button" class="outline-btn" id="cancelMarkBtn" hidden>Soltar marca</button>
        <button type="button" class="outline-btn" data-close-dialog>Cerrar</button>
        <button type="button" class="primary-btn" id="resolveAction" data-primary-submit>Registrar resultado <span>✓</span></button>
      </div>
    </form>
  </dialog>
`;
