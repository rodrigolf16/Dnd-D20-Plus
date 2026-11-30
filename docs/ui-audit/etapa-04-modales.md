# Auditoría UI/UX — Etapa 4: Modales (`<dialog>`) del DM → Acciones Directas, Popovers y Paneles Livianos

- **Etapa:** Etapa 4 de 8
- **Fecha:** 2026-11-28
- **Contexto físico confirmado:** DM con **notebook personal + TV de mesa (2 pantallas)**. Jugadores con **hojas físicas, celulares (PWA) y dados físicos**.
- **Uso real de estas superficies:** Interrupciones y formularios del DM durante el combate (anotar d20/daño físico, ajustar PG exactos, descontar movimiento, resolver enemigos en 0 PG, cargar iniciativas), preparación del mapa (URL de fondo, pines, añadir adversarios) y configuración de mesa (celulares QR, ficha completa, importar JSON, Nivel20, ajustes, ayuda).
- **Superficies y archivos auditados (19 `<dialog>` en total — solo lectura en esta fase):**
  - Templates: `src/presentation/templates/modals-action-template.js`, `modals-combat-template.js`, `modals-entity-template.js`, `modals-mobile-sync-template.js`, `modals-system-template.js`, `shell-template.js`, `map-toolbar-template.js`, `map-prep-reserve-template.js`
  - Controladores y helpers: `src/presentation/shared/dom.js`, `src/presentation/controllers/action-modal-controller.js`, `action-modal-configurator.js`, `action-modal-view.js`, `combat-controls-controller.js`, `combatant-modals-controller.js`, `enemy-defeated-controller.js`, `system-modals-controller.js`, `mobile-sync-controller.js`, `navigation-controller.js`, `src/presentation/map/dm-map-controller.js`, `dm-map-bg-editor.js`
  - Renderers: `src/presentation/renderers/sheet-init-renderer.js`, `action-groups-renderer.js`, `encounter-weapons-spells-renderer.js`
  - Estilos: `src/styles/base/tokens-reset.css`, `src/styles/components/ui-08.css`, `src/styles/features/feature-01.css`, `feature-02.css`, `feature-03.css`, `feature-04.css`, `feature-05.css`, `feature-11.css`, `feature-12.css`
- **Objetivo único principal de esta etapa** *(regla `impeccable/distill`)*:
  > **Eliminar ventanas emergentes bloqueantes innecesarias para que el DM pueda anotar dados, ajustar vida, cargar enemigos y preparar el mapa sin perder de vista el tablero ni luchar contra formularios largos.**
- **Skills leídas y scripts ejecutados (con evidencia real):**
  1. `en/impeccable/reference/distill.md` y `clarify.md` (lectura completa)
  2. `en/ui-ux-pro-max/ui-ux-pro-max/scripts/search.py` (ejecutado ×4: `ux` modal/dialog/popover/drawer/inline-edit/focus, `ux` confirmation/destructive/undo/form-validation, `ux` progressive-disclosure/sheet/overlay, `style` dark theme modal surface/elevation)
  3. `en/jakubkrehel-design-skills/skills/better-layout/SKILL.md` (lectura completa)
  4. `en/vercel-web-design-guidelines/SKILL.md` + `references/command.md` (lectura completa + auditoría `file:line`)
  5. `zh/review-ui-design-zh-en/review-ui-design/SKILL.md` + `references/interaction-quality.md` + **`scripts/contrast.py`** (ejecutado sobre 33 pares reales de color/borde/estado en los estilos de modales)
  6. `zh/7viow-ux-skills-zh/skills/7viow-ux-review/SKILL.md` + `references/severity-guide.md` (lectura completa)
  7. `es/design-system-skill-es/.claude/skills/yas-audit/SKILL.md` (lectura completa)
- **Tipo de evidencia y alcance:** Inspección directa de los 5 archivos de templates, 12 controladores/renderers y 9 hojas CSS + cálculo matemático de contraste WCAG vía `scripts/contrast.py` (**Comprobado**). El comportamiento visual real en la notebook física del DM tras los cambios queda como **No verificado** hasta la prueba en Chrome post-implementación.

---

## 1. Puntuación de Salud Actual (`yas-audit` · Pre-Rediseño Etapa 4)

| # | Categoría | Puntaje | Hallazgo clave comprobado |
| :--- | :--- | :---: | :--- |
| 1 | Pertinencia de superficie y flujo en mesa (`impeccable/distill`, `7viow`) | **1/4** | Hay **19 `<dialog>` bloqueantes con fondo desenfocado** para tareas que van desde 1 solo campo de URL (`#mapUrlDialog`) hasta un aviso automático en pleno combate (`#enemyDefeatedDialog`), además de **1 modal 100% huérfano** (`#spellPickerDialog`). |
| 2 | Estructura espacial y scroll en notebook (`better-layout`) | **1/4** | Todos los modales comparten un único ancho rígido (`510px`) y hacen scroll entero sin cabecera ni pie fijos: en `680px` de alto, `#combatantDialog` (11 campos), `#actionDialog`, `#editDialog` y `#sheetDialog` empujan fuera de vista tanto la `×` como el botón principal. |
| 3 | Claridad verbal, estados y consistencia (`impeccable/clarify`, `interaction-quality`) | **2/4** | `#helpDialog` describe la interfaz vieja ("panel derecho"); `#nivel20Dialog` duplica «Copiar iniciativa»; `#manualDialog` ofrece toggles sin efecto visible; `#initiativeDialog` dice «Ordenar de mayor a menor» pero anula el reordenamiento manual con `↑/↓`; `#enemyDefeatedDialog` borra sin confirmación ni deshacer. |
| 4 | Accesibilidad, teclado y foco (`vercel`, `ui-ux-pro-max`, `contrast.py`) | **1/4** | `openDialog()` no devuelve el foco al disparador al cerrar; clicar fuera no cierra ningún modal; `Enter` no envía los formularios; falta `overscroll-behavior: contain` y `prefers-reduced-motion`; `outline: 0` sin `:focus-visible`; bordes de input (`1.62:1`) y dialog (`1.98:1`) fallan WCAG non-text `3.0:1`; estados `disabled` (`1.98:1` y `3.35:1`) fallan AA; 5 botones solo-icono sin `aria-label`. |
| 5 | Coherencia entre vistas y preparación para Etapa 5 (`yas-audit`) | **2/4** | El diseño visual oscuro-oliva y los badges de veredicto (`Impacta/Crítico/Falla`, `8.85:1–10.43:1`) son sólidos y legibles, y `#mobileSyncDialog` está bien estructurado, pero los 5 modales del menú lateral fragmentan la configuración y `#sheetDialog` es demasiado angosto para consultar fichas largas. |
| **Total** | | **7/20** | **Banda: Pobre — Exceso de interrupciones bloqueantes, problemas sistémicos de teclado/foco/scroll y oportunidad clara de reducir de 19 a ~5 superficies livianas.** |

---

## 2. Inventario Completo de los 19 `<dialog>` Actuales

| # | Modal (`id`) | Archivo | Frecuencia en mesa | Campos / controles | Problema principal comprobado | Destino propuesto |
| :-: | :--- | :--- | :---: | :---: | :--- | :--- |
| 1 | `#actionDialog` | `modals-action` | **Muy alta** (cada ataque/conjuro) | 6 toggles + 4 selects + 2 tarjetas dados + 3 botones | Tapa el centro del mapa justo cuando el DM verifica alcance y objetivo; sin pie fijo ni envío con `Enter`. | **Panel lateral derecho deslizable (`~420px`)** sin tapar el mapa, con pie fijo y `Enter`. |
| 2 | `#spellPickerDialog` | `modals-action` | **Nula (muerto)** | Lista dinámica + Cerrar | **100% huérfano** tras Etapas 2 y 3 (ningún botón lo abre ya). | **Eliminar por completo** (código y CSS muertos). |
| 3 | `#usesDialog` | `modals-action` | Baja | 3 campos + 2 botones | Modal entero solo para sumar un contador desde la pestaña `✦ Usos`. | **Formulario plegable inline** dentro de la pestaña `✦ Usos`. |
| 4 | `#customActionDialog` | `modals-combat` | Baja | 4 campos + 2 botones | Modal entero para crear una acción personalizada desde `★ Clase y Adic.`. | **Formulario plegable inline** dentro de `★ Clase y Adic.`. |
| 5 | `#hpDialog` | `modals-combat` | **Alta** | 3 campos + 2 botones | Tapa todo el tablero con blur solo para restar/sumar un número de PG; no envía con `Enter`. | **Popover / mini-panel rápido** (`Daño / Curar / Fijar` en 3 chips + número auto-seleccionado + `Enter`). |
| 6 | `#initiativeDialog` | `modals-combat` | Media (inicio de combate) | N filas (input + `↑`/`↓`) + 2 botones | «Ordenar de mayor a menor» pisa el orden manual de `↑/↓`; botones `↑/↓` sin `aria-label` y disabled `1.98:1`. | **Panel liviano / popover** con `Tab`/`Enter` ágil y dos acciones claras: `Guardar orden` y `Ordenar por número`. |
| 7 | `#nivel20Dialog` | `modals-combat` | Muy baja | 1 URL + 4 botones | Modal entero para 1 enlace + botón `Copiar iniciativa` duplicado del menú lateral. | **Consolidar** como pestaña en un único panel **Ajustes y Herramientas de Mesa**. |
| 8 | `#importDialog` | `modals-combat` | Muy baja | 1 select + 2 botones | Paso puente casi vacío (la mitad solo redirige a `#editDialog`). | **Consolidar** como pestaña en **Ajustes y Herramientas de Mesa**. |
| 9 | `#editDialog` | `modals-entity` | Baja–Media | 9 campos + 2 img + 3 botones | Largo en notebook (empuja `Guardar`/`Eliminar` fuera de vista); `PG` en texto `"53/63"`; usa `confirm()`. | **Panel lateral / modal destilado** con cabecera/pie fijos, retrato plegable y PG claro. |
| 10 | `#manualDialog` | `modals-entity` | Muy baja | 2 toggles simbólicos + 1 importar JSON | `PHB`/`DMG` no producen cambio visible en juego; solo sirve para importar acciones JSON. | **Consolidar** dentro de la pestaña `Importar / Datos` de **Ajustes y Herramientas**. |
| 11 | `#movementDialog` | `modals-entity` | Media (Encuentro / móvil) | 5 presets + 2 campos + 3 botones | Modal bloqueante completo solo para descontar metros. | **Popover / mini-panel compacto** con los 5 botones rápidos de metros + `Enter`. |
| 12 | `#combatantDialog` | `modals-entity` | Media–Alta | **11 campos** + checkbox + 2 img + 2 botones | Excede el alto de una notebook (`680px`), obligando a scrollear para crear un enemigo común. | **Modal/panel destilado en 2 niveles:** 5 campos esenciales visibles + `<details>` opcional (`Ataque, velocidad, iniciativa e imagen`). |
| 13 | `#mobileSyncDialog` | `modals-mobile-sync` | Baja (inicio de sesión) | Estado + QR + código + URL + lista | Bien diseñado en general, pero expone `URL pública GitHub Pages` siempre visible y `↻` sin `aria-label`. | **Conservar como modal limpio**, plegando `URL avanzada` y mejorando accesibilidad. |
| 14 | `#helpDialog` | `modals-system` | Muy baja | 3 bloques de texto + Cerrar | **Desactualizado:** aún habla del viejo layout ("Panel derecho de dados") y omite atajos reales. | **Consolidar y actualizar** como pestaña `? Guía y Atajos` dentro de **Ajustes y Herramientas**. |
| 15 | `#settingsDialog` | `modals-system` | Muy baja | 1 checkbox + Export/Import + Reiniciar | Pequeño y fragmentado respecto a Nivel20, Importar y Manuales. | **Base del panel unificado** `⚙ Mesa y Ajustes` (con confirmación clara en `Reiniciar`). |
| 16 | `#sheetDialog` | `modals-system` | Media | 12 secciones largas en chips + 2 botones | Angosto (`510px`, `60vh`) y sin pestañas: pared de chips difícil de leer que tapa el combate. | **Panel lateral deslizable (`~520px`, `100dvh`) con 4 pestañas** (`Resumen`, `Rasgos`, `Armas y Conjuros`, `Equipo`). |
| 17 | `#mapMarkerDialog` | `modals-system` | Baja–Media | 4 campos + 2 botones | Tapa el centro del mapa justo donde se inserta el pin; usa `<select>` en vez de chips de ícono/color. | **Formulario inline en `⚙ Preparar mapa → Reserva y Pines`** con chips visuales de ícono y color. |
| 18 | `#mapUrlDialog` | `modals-system` | Baja | **1 solo campo URL** + 2 botones | Un modal bloqueante entero para pegar una sola URL desde dentro de `⚙ Preparar mapa`. | **Campo desplegable inline** directo en `⚙ Preparar mapa → Escena y Cuadrícula`. |
| 19 | `#enemyDefeatedDialog` | `modals-system` | **Alta** (cada enemigo que cae) | 3 botones en modal bloqueante | Congela la pantalla en medio de ataques en área; `Eliminar del encuentro` es **irreversible y sin deshacer**; título confuso si el DM elige dejarlo caído. | **Barra flotante no bloqueante** (`☠ <Nombre> en 0 PG → [Dejar caído] [Quitar del mapa] [Eliminar]`) + ventana de **Deshacer (6 s)** o confirmación en borrado. |

---

## 3. Hallazgos y Anotaciones Detalladas (Evidencia + Severidad)

> **Estado (`yas-audit`):** `Comprobado` · `Hipótesis` · `No verificado`  
> **Severidad (`7viow-ux-review`):** `Alta` · `Media` · `Baja`

### [E4-01] Modales bloqueantes tapan el tablero justo en las 3 acciones más frecuentes del combate
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:** `src/presentation/templates/modals-action-template.js#L5-L131` (`#actionDialog`), `modals-combat-template.js#L34-L57` (`#hpDialog`), `modals-system-template.js#L140-L152` (`#enemyDefeatedDialog`), `src/styles/features/feature-02.css#L26-L41` (`dialog::backdrop` oscuro `#080a08bf` + `blur(4px)`).
- **Flujo afectado:** `Ver posición/distancia en el mapa → anotar d20/daño o ajustar PG → enemigo cae a 0 PG → seguir con el siguiente objetivo`
- **Por qué molesta / carga cognitiva:** En cada turno el DM necesita mirar el tablero para confirmar cobertura, alcance y quién está junto a quién. Hoy cualquier ataque (`#actionDialog`), daño exacto (`#hpDialog`) o enemigo que llega a 0 PG (`#enemyDefeatedDialog`) oscurece y desenfoca el 100% de la pantalla. Peor aún: con un conjuro en área que baja a 3 enemigos a 0 PG, `#enemyDefeatedDialog` interrumpe el ritmo cada vez.
- **Reparación mínima recomendada:** Pasar `#actionDialog` a **panel lateral derecho deslizable** (deja visible el mapa a la izquierda), `#hpDialog` y `#movementDialog` a **popovers/mini-paneles compactos**, y `#enemyDefeatedDialog` a una **barra flotante no bloqueante** con acción rápida y opción de deshacer.

### [E4-02] Falla sistémica de teclado, foco, cierre y scroll en los 19 `<dialog>` (`ui-ux-pro-max`, `vercel`, `better-layout`)
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:**
  - `src/presentation/shared/dom.js#L4-L10`: `openDialog()` llama `dialogEl.showModal()` sin guardar `document.activeElement` ni devolver el foco al cerrar; tampoco escucha clic sobre el backdrop (`e.target === dialogEl`) para cerrar.
  - `src/presentation/templates/modals-*.js`: todos usan `<form method="dialog">`, pero todos los botones principales (`#resolveAction`, `#applyHpDelta`, `#saveMovement`, `#saveEnemy`, `#saveCharacter`, `#saveUseCounter`, `#saveCustomAction`, `#saveMapMarkerBtn`, `#applyMapUrlBtn`, `#saveN20Settings`, `#saveAllInitiatives`) son `type="button"`. Presionar `Enter` dentro de un campo no ejecuta la acción principal (y puede cerrar el formulario sin guardar).
  - `src/styles/features/feature-02.css#L26-L36`: `max-height: calc(100vh - 36px)` (en lugar de `100dvh`), falta `overscroll-behavior: contain` (el scroll se escapa al fondo), y el modal scrollea como un solo bloque sin cabecera ni pie fijos (en `680px` de alto, `.dialog-close` con `position: absolute` y `.dialog-buttons` desaparecen al scrollear).
- **Flujo afectado:** `Abrir cualquier diálogo → teclear valor → pulsar Enter → volver al botón que lo abrió`
- **Reparación mínima recomendada:** Centralizar en `dom.js` un ciclo de vida único para todos los diálogos/drawers: guardar disparador y restaurar foco en `close`, cerrar al clicar backdrop (salvo cambios sin guardar críticos), manejar `Enter` para ejecutar el botón primario de formularios cortos, y usar layout flex vertical (`max-height: calc(100dvh - 28px)`, `overscroll-behavior: contain`) con **cabecera fija + cuerpo scrollable + pie fijo**.

### [E4-03] Un modal 100% huérfano (`#spellPickerDialog`) y 4 modales sobredimensionados para 1–4 campos
- **Estado:** Comprobado · **Severidad:** Media (Alta en deuda de UX)
- **Evidencia:**
  - `#spellPickerDialog` (`modals-action-template.js#L134-L145`, `action-modal-controller.js#L26-L47`, `feature-04.css#L133-L174`): grep completo sobre `src/` confirma que `openSpellPicker` se importa en `main.js#L20,37` pero **ningún elemento de la interfaz lo invoca** porque Etapas 2 y 3 ya listan conjuros directamente en sus pestañas `✧ Conjuros`.
  - `#mapUrlDialog` (`modals-system-template.js#L125-L137`): un `<dialog>` completo para **1 único `<input type="url">`** disparado desde dentro de `⚙ Preparar mapa`.
  - `#mapMarkerDialog` (`modals-system-template.js#L78-L122`): tapa el mapa donde inserta el pin y usa dos `<select>` nativos para 8 íconos y 5 colores.
  - `#usesDialog` (`modals-action-template.js#L148-L172`) y `#customActionDialog` (`modals-combat-template.js#L3-L31`): modales de 3–4 campos disparados desde una sola pestaña contextual.
- **Flujo afectado:** `Pegar URL de mapa / poner un pin / añadir contador o acción rápida`
- **Reparación mínima recomendada:** Eliminar `#spellPickerDialog` (y su CSS/función huérfana) y convertir los otros 4 en **desplegables/formularios inline** dentro de sus propias pestañas (`⚙ Preparar mapa`, `✦ Usos`, `★ Clase y Adic.`).

### [E4-04] Riesgo de pérdida accidental y contradicción funcional en `#enemyDefeatedDialog` e `#initiativeDialog`
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:**
  - `src/presentation/controllers/enemy-defeated-controller.js#L41-L54`: `#enemyRemoveEncounterBtn` elimina definitivamente al combatiente y su token del estado **en 1 clic, sin confirmación ni botón «Deshacer»** (`ui-ux-pro-max` / `vercel` regla *Destructive actions need confirmation or undo*). Además el título dice `☠ Adversario eliminado` aunque la primera opción sea `Mantener caído en el mapa`.
  - `src/presentation/renderers/sheet-init-renderer.js#L72-L85` + `combat-controls-controller.js#L147-L151`: el DM puede reordenar manualmente con `↑/↓` (ej. dote *Alerta*), pero el único botón de guardar (`#saveAllInitiatives`, «Ordenar de mayor a menor ✓») llama a `applyAllInitiatives()`, que **vuelve a ordenar por valor numérico**, deshaciendo el orden manual si los números difieren.
- **Flujo afectado:** `Enemigo llega a 0 PG` y `Ajustar orden de iniciativa (Alerta)`
- **Reparación mínima recomendada:** En enemigo en 0 PG, cambiar el título a `☠ <Nombre> llegó a 0 PG`, pasar a barra flotante no bloqueante y añadir botón **«Deshacer»** en el toast (por 6 s) al quitar del mapa o eliminar del encuentro. En iniciativa, ofrecer `Guardar orden actual` (respeta `↑/↓`) junto a `Ordenar de mayor a menor ✓`.

### [E4-05] Formulario `#combatantDialog` saturado (11 campos) y fragmentación de 5 modales del menú lateral
- **Estado:** Comprobado · **Severidad:** Media
- **Evidencia:**
  - `src/presentation/templates/modals-entity-template.js#L89-L126`: `#combatantDialog` apila 11 campos + checkbox + 2 botones de imagen + 2 botones de pie → excede `680px` de alto en notebook.
  - `src/presentation/templates/shell-template.js#L51-L82` + `navigation-controller.js#L70-L80`: el menú `☰` dispara 5 modales separados y escuetos (`#importDialog`, `#nivel20Dialog`, `#manualDialog`, `#helpDialog`, `#settingsDialog`), con contenido redundante (`#copyInitOrderBtn` repetido con `#shareBtn`; `#manualEntry` solo redirige a `#editDialog`), desactualizado (`#helpDialog` refiere al layout previo a Etapas 2–3) o sin efecto visible (`PHB`/`DMG` en `#manualDialog`).
  - `src/presentation/templates/modals-system-template.js#L64-L75` + `sheet-init-renderer.js#L7-L43`: `#sheetDialog` mete 12 secciones largas de chips en `510px × 60vh` sin pestañas ni filtro.
- **Flujo afectado:** `Añadir enemigos en medio de una escena`, `Consultar ficha completa`, `Importar JSON o ajustar encuentro`
- **Reparación mínima recomendada:** Destilar `#combatantDialog` a 5 campos esenciales + acordeón `<details>` para detalles opcionales; transformar `#sheetDialog` en **panel lateral ancho (`~520px`, `100dvh`) con 4 pestañas**; y unificar los 5 diálogos del menú lateral en **1 solo panel de «Mesa y Ajustes» con pestañas** (actualizando la guía con el nuevo flujo y atajos).

### [E4-06] Contraste WCAG, accesibilidad y checklist `vercel-web-design-guidelines` (`file:line`)
- **Estado:** Comprobado · **Severidad:** Media (Alta en accesibilidad de teclado y contraste no textual)
- **Evidencia medida con `scripts/contrast.py` (33 combinaciones reales):**
  - **Fallos WCAG detectados:**
    - `src/styles/features/feature-02.css:100` — borde de input/select (`#3a4234` sobre `#1a1e18`): **`1.62:1` (FAIL non-text `3.0:1`)**.
    - `src/styles/features/feature-02.css:32` — borde exterior de `dialog` (`#3c4536` sobre `#080a08`): **`1.98:1` (FAIL non-text `3.0:1`)**.
    - `src/styles/features/feature-05.css:95` — botones `↑/↓` deshabilitados (`opacity: 0.3` → `#4b5244` sobre `#1d231a`): **`1.98:1` (FAIL)**.
    - `src/styles/features/feature-03.css:114` — `.primary-btn:disabled` (`opacity: 0.45` → `#677355` sobre `#1a1e18`): **`3.35:1` (FAIL AA `4.5:1`)**.
  - **Combinaciones verificadas OK (conservar):** textos de diálogo `#a1a899/#1a1e18` (`6.90:1`), etiquetas `#b8bfb0/#1a1e18` (`8.95:1`), inputs `#e3e7d9/#121510` (`14.64:1`), veredictos `.hit-verdict` (`hit` `10.36:1`, `crit` `10.43:1`, `miss` `8.85:1`), `.danger-btn` (`9.52:1`), `.toast` (`12.19:1`), `.qty-pill` (`10.37:1`), `.copy-clip-btn` (`10.61:1`).
- **Hallazgos `vercel-web-design-guidelines` (`file:line`):**
  - `src/presentation/templates/modals-action-template.js:97,116` — `#copyAttackFormulaBtn` y `#copyDamageFormulaBtn` (solo ícono `📋`) sin `aria-label`.
  - `src/presentation/templates/modals-mobile-sync-template.js:35` — `#msRegenCodeBtn` (solo ícono `↻`) sin `aria-label`.
  - `src/presentation/renderers/sheet-init-renderer.js:62` — botones `.up-btn` (`↑`) y `.down-btn` (`↓`) sin `aria-label` con nombre del combatiente.
  - `src/presentation/templates/modals-action-template.js:101,120`, `modals-combat-template.js:41`, `modals-entity-template.js:10,13,15,78,96,98,100-102`, `sheet-init-renderer.js:62` — inputs numéricos sin `inputmode="numeric"` / `inputmode="decimal"` ni `tabular-nums`.
  - `src/styles/features/feature-02.css:105` y `src/styles/components/ui-08.css:158` — `outline: 0` sin `:focus-visible` visible.
  - `src/styles/features/feature-02.css:16,28` — falta `@media (prefers-reduced-motion: reduce)` en `.toast` y `overscroll-behavior: contain` + `100dvh` en `dialog`.
  - `src/presentation/templates/modals-combat-template.js:83` y `modals-system-template.js:131` — uso de `...` en lugar de `…` en placeholders.
  - `src/presentation/templates/modals-system-template.js:146` — `style="flex-wrap:wrap"` inline redundante (ya definido en `feature-03.css:83`).

---

## 4. Propuesta de Destilación en 3 Niveles (`impeccable/distill`)

### Nivel 0 — ACCIONES DIRECTAS / INLINE (Sin abrir ventana emergente)
1. **Cargar mapa desde URL** (antes `#mapUrlDialog`): al tocar `🔗 URL fondo` dentro de `⚙ Preparar mapa → Escena y Cuadrícula`, se abre una fila inline `URL + [Cargar ✓] + [×]`.
2. **Nuevo pin libre en el mapa** (antes `#mapMarkerDialog`): formulario compacto inline dentro de `⚙ Preparar mapa → Reserva y Pines` con botones visuales de ícono y color en 1 clic.
3. **Añadir contador de usos** (antes `#usesDialog`) y **Nueva acción personalizada** (antes `#customActionDialog`): formularios plegables inline dentro de sus propias pestañas (`✦ Usos` y `★ Clase y Adic.`).
4. **Adversario en 0 PG** (antes `#enemyDefeatedDialog`): **barra flotante no bloqueante** en la parte inferior del tablero (`☠ Goblin #1 llegó a 0 PG · [Dejar caído] [Quitar del mapa] [Eliminar]`), con **Deshacer (6 s)** si quita/elimina.

### Nivel 1 — POPOVERS Y PANELES LATERALES LIVIANOS (Dejan ver el tablero de fondo)
5. **Ajustar vida exacta (PG)** (antes `#hpDialog`) y **Registrar desplazamiento** (antes `#movementDialog`): **popovers / mini-paneles flotantes** sin desenfocar el mapa, con presets en 1 clic (`Daño / Curar / Fijar`, `1,5 / 3 / 4,5 / 9 / Todo`), monto auto-seleccionado y confirmación con `Enter`.
6. **Registrar ataque / conjuro / acción con dados físicos** (antes `#actionDialog`): **panel lateral derecho deslizable (`~420px`, `100dvh`)** con cabecera y pie fijos (`Cerrar` + `Registrar ✓`), dejando visible el mapa táctico a la izquierda mientras se anotan el d20 y el daño.
7. **Ficha completa del personaje** (antes `#sheetDialog`): **panel lateral derecho ancho (`~520px`, `100dvh`)** con **4 pestañas** (`Resumen`, `Rasgos y Dotes`, `Armas y Conjuros`, `Equipo`) para consultar sin scroll eterno y listo para desacoplar en Etapa 5.
8. **Cargar iniciativas físicas** (antes `#initiativeDialog`): panel liviano con navegación rápida `Tab`/`Enter` entre combatientes y dos botones honestos: `Guardar orden` y `Ordenar de mayor a menor ✓`.

### Nivel 2 — MODALES DEDICADOS DESTILADOS (Solo cuando realmente aportan foco)
9. **Añadir adversario** (`#combatantDialog`): destilado a **5 campos esenciales** (`Nombre`, `Cantidad`, `PG`, `CA`, `Enviar a Reserva`) + acordeón cerrado `▸ Ataque, velocidad, iniciativa e imagen (opcional)` — entra 100% en notebook sin scroll.
10. **Editar combatiente** (`#editDialog`): cabecera/pie fijos, retrato plegable si no se edita imagen y botón destructivo `🗑 Eliminar` separado a la izquierda.
11. **Conectar celulares (QR en vivo)** (`#mobileSyncDialog`): se conserva limpio y de alto contraste para escanear en mesa, plegando la `URL pública` bajo `⚙ Avanzado`.
12. **Panel unificado «Mesa y Ajustes»** (consolida `#settingsDialog`, `#importDialog`, `#nivel20Dialog`, `#manualDialog` y `#helpDialog` en **4 pestañas**: `⚙ Encuentro`, `♙ Importar`, `🔗 Nivel20`, `? Guía y Atajos` actualizada).

### Eliminado por muerto / redundante
- **`#spellPickerDialog`** (template + `openSpellPicker()` + CSS `.spell-picker-*`): 100% huérfano tras Etapas 2 y 3.
- **Botón duplicado `Copiar iniciativa`** dentro de Nivel20 (ya existe en el menú lateral `☰`) y **paso puente `#importDialog → Editar a mano`**.

---

## 5. Comparativa de Reducción Esperada

| Métrica | Antes (Actual) | Después (Propuesta Etapa 4) |
| :--- | :---: | :---: |
| Ventanas `<dialog>` bloqueantes totales | **19** | **4–5** (el resto pasa a inline, popover, barra flotante o drawer lateral) |
| Modales bloqueantes en pleno combate (tapan mapa) | **4** (`Ataque`, `PG`, `Movimiento`, `Enemigo 0 PG`) | **0** (drawer lateral + popovers + barra no bloqueante) |
| Modales escuetos en menú lateral `☰` | **5 separados** | **1 panel organizado con 4 pestañas** |
| Campos visibles iniciales al crear un enemigo | **11** (con scroll en notebook) | **5 esenciales** + acordeón opcional (sin scroll) |
| Código muerto (`#spellPickerDialog`) | 1 modal + CSS + handler | **0** |

---

## 6. Hallazgos Positivos (Qué Conservar Intacto · `yas-audit` / `review-ui-design`)

1. **Veredicto vivo del d20 físico (`.hit-verdict`):** calcular al instante `¡IMPACTA!`, `¡CRÍTICO! (20 NAT)` (que además tilda automáticamente ×2 dados) o `FALLA` contra la CA del objetivo con contraste AAA (`8.85:1–10.43:1`) es excelente para la mesa física.
2. **Modal de celulares con QR (`#mobileSyncDialog`):** el QR sobre fondo claro (`#f5f5ef`), el código de sala en tipografía monoespaciada grande y los chips vivos de celulares conectados funcionan muy bien; solo necesita ocultar el campo técnico de URL bajo «Avanzado».
3. **Preservación de contratos DOM:** todos los controladores desacoplan lógica de dominio (`use-cases/`) de la vista, lo que permite convertir modales en inline/drawers/popovers sin reescribir reglas D&D 2024.

---

## 7. Hipótesis y Aspectos No Verificados (`yas-audit`)

- **Hipótesis 1:** Pasar el registro de ataques/conjuros (`#actionDialog`) a un **panel lateral derecho (`~420px`) sin backdrop borroso** reducirá la fricción del DM en el Mapa Táctico porque podrá seguir viendo distancias, casillas y posiciones mientras anota el d20 y el daño físico. *Cómo verificar:* prueba real en Chrome sobre un combate en el Mapa Táctico.
- **Hipótesis 2:** Reemplazar el modal de enemigo en 0 PG por una **barra flotante no bloqueante con «Deshacer»** agilizará los conjuros en área sin causar eliminaciones accidentales. *Cómo verificar:* bajar 2–3 enemigos a 0 PG seguidos y probar «Quitar del mapa», «Eliminar» y «Deshacer».
- **No verificado:** Comportamiento real de posicionamiento de popovers en pantallas `1280×680` y en la ventana flotante compacta (`560×820px`) hasta probarlo visualmente en Chrome.

---

## 8. Criterios de Aceptación para Implementación de Etapa 4

- [x] Aprobación del usuario sobre las 3 decisiones clave de diseño (ver Sección 9).
- [x] Eliminación limpia de `#spellPickerDialog` y consolidación acordada de modales sin romper ningún flujo ni ID necesario en controladores.
- [x] Ciclo de vida accesible común en todos los diálogos/drawers: foco devuelto al cerrar, cierre con clic fuera y `Esc`, `Enter` ejecuta acción principal, cabecera/pie fijos, `overscroll-behavior: contain`, `100dvh`, `:focus-visible`, `prefers-reduced-motion`, `tabular-nums`, `inputmode` y contraste WCAG AA/non-text verificado con `scripts/contrast.py`.
- [x] Protección ante borrado accidental (botón «Deshacer» por 6–6,5 s en barra de 0 PG y confirmación en reinicio/borrado).
- [x] Clean Architecture intacta: ningún archivo > 200 líneas y `python .agents/skills/clean-architecture/scripts/verify-standards.py` con código `0` (`233` archivos, máx. `199` líneas).

---

## 9. Decisiones Pendientes del Usuario (Antes de Modificar `src/`)

1. **Cómo abrir el registro de ataques/conjuros y la ficha completa:**
   - ¿Preferís que **ambos se abran como un panel lateral deslizable a la derecha** (dejando visible el mapa a la izquierda sin oscurecer toda la pantalla), o preferís dejar **el registro de ataques como ventana flotante compacta** y solo pasar la **ficha completa** a panel lateral con pestañas?
2. **Qué hacer cuando un enemigo llega a 0 PG y con los ajustes rápidos (vida exacta y movimiento):**
   - ¿Preferís pasar **«Enemigo en 0 PG» a una barra flotante que no congela la pantalla** (con botones rápidos `Dejar caído / Quitar del mapa / Eliminar` y opción de **Deshacer**) y los **ajustes de vida exacta y movimiento a mini-paneles flotantes** rápidos, o preferís mantener el aviso en el centro de la pantalla para no pasarlo por alto?
3. **Qué hacer con las 5 ventanas pequeñas del menú lateral (Ajustes, Importar personaje, Nivel20, Manuales y Guía rápida) y los 4 formularios chicos (URL de mapa, Pin libre, Contador de usos y Acción personalizada):**
   - ¿Preferís **unificar las 5 del menú en 1 solo panel con pestañas** (actualizando la guía) + **pasar los 4 formularios chicos a desplegables directos dentro de su propia pantalla**, o preferís mantenerlas como ventanas separadas pero más livianas y ordenadas?

---

## 10. Decisiones Confirmadas del Usuario y Cierre de Etapa 4 (2026-11-28)

- **Decisión 1 (Drawers laterales derechos sin tapar el mapa):** Tanto `#actionDialog` (registro de ataques/conjuros/dados físicos) como `#sheetDialog` (Ficha completa reorganizada en 4 pestañas: `Resumen`, `Rasgos y Dotes`, `Armas y Conjuros`, `Equipo y Notas`) ahora abren como paneles laterales deslizables a la derecha (`100dvh`, cabecera y pie fijos, sin backdrop borroso bloqueante).
- **Decisión 2 (Barra flotante no bloqueante con Deshacer + Popovers rápidos):** `#enemyDefeatedDialog` se reemplazó por `#enemyDefeatedBar` (barra flotante con cola para múltiples enemigos en área y botón **Deshacer** durante 6–6,5 s al quitar del mapa o eliminar del encuentro). `#hpDialog` (con 3 chips de modo `Daño / Curar / Fijar`, presets `5/10/15/20` y monto auto-seleccionado) y `#movementDialog` (con 5 presets de metros) ahora abren como popovers flotantes livianos con `Enter` para confirmar y cierre al clicar afuera o pulsar `Esc`.
- **Decisión 3 (Hub unificado con 4 pestañas + 4 formularios inline):** Los 5 modales del menú lateral (`#settingsDialog`, `#importDialog`, `#nivel20Dialog`, `#manualDialog`, `#helpDialog`) se consolidaron en `#tableHubDialog` (`⚙ Encuentro`, `♙ Importar y Datos`, `🔗 Nivel20`, `? Guía y Atajos` actualizada), eliminando el duplicado de «Copiar iniciativa». Los 4 formularios chicos pasaron a desplegables inline en su contexto (`#mapUrlInlineForm`, `#mapMarkerInlineForm` con chips visuales de ícono y color, `#usesInlineForm`, `#customActionInlineForm`).
- **Destilación y limpieza adicional:** Se eliminó `#spellPickerDialog` y `openSpellPicker()` (100% huérfanos); `#combatantDialog` se destiló a 5 campos esenciales + acordeón opcional; `#editDialog` plegó la sección de retrato; `#initiativeDialog` incorporó navegación rápida con `Enter` entre filas, `aria-label` en `↑/↓` y dos acciones claras (`Guardar orden` vs `Ordenar mayor → menor ✓`); `#mobileSyncDialog` plegó la URL pública bajo «Avanzado» y añadió `aria-label` al regenerador `↻`.
- **Ciclo de vida común y accesibilidad (`dom.js` + `modals-v4-*.css`):** restauración de foco al cerrar, cierre con clic afuera y `Esc`, envío con `Enter`, `overscroll-behavior: contain`, `100dvh`, `:focus-visible`, `prefers-reduced-motion`, `tabular-nums`, `inputmode`, y contraste WCAG verificado vía `scripts/contrast.py` (`3.30:1–3.69:1` en bordes non-text, `5.16:1–5.48:1` en deshabilitados, `7.92:1–14.71:1` en pestañas/chips/barras).
- **Verificación de cierre:**
  - `python .agents/skills/clean-architecture/scripts/verify-standards.py` → **PASSED** (`233` archivos, máx. `199` líneas, `0` errores).
  - Verificación de IDs DOM y referencias eliminadas → **0 referencias huérfanas** a los 11 modales retirados/consolidados; de **19 `<dialog>` bloqueantes** quedaron solo **5 modales enfocados + 2 drawers laterales + 2 popovers flotantes**.
  - Validación visual en Chrome real → pendiente de prueba del usuario al recargar la extensión.
