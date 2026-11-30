# Auditoría UI/UX — Etapa 8: Sistema de Diseño Unificado, Contraste WCAG, Atajos de Teclado y Pulido Final

- **Etapa:** Etapa 8 de 8 (Cierre transversal del Overhaul UI/UX)
- **Fecha:** 2026-11-30
- **Contexto físico confirmado (bloqueado):** DM con **notebook personal + TV de mesa (2 pantallas)**. Jugadores con **hojas físicas, dados físicos en mesa y celulares (`player.html` PWA)** que también envían dados virtuales en 3D al TV; más los 12 ajustes post-feedback de Etapa 7 (paredes magnéticas/curvas/libres/auto-detección, Modo Mazmorra, 5 mapas preparados en IndexedDB, menú contextual de clic derecho, flecha de alcance en vivo, bestiario Nivel20 y reserva libre).
- **Superficies y archivos auditados (solo lectura — 0 archivos de `src/` modificados todavía):**
  1. **Popup de extensión:** `src/extension/popup/popup.html`, `popup.css`, `popup.js`
  2. **Mapa Táctico DM y Shell:** `index.html`, `sidepanel.html`, `src/presentation/controllers/navigation-controller.js`, `src/presentation/map/dm-map-prep-controller.js`, `dm-map-pointer-tools.js`, `dm-map-context-menu.js`, `dm-map-pin-pick.js`, `dm-map-reserve-drag.js`, `dm-map-bg-editor.js`, `dm-map-marker-inline.js`, `dm-map-summary-dock.js`, `src/presentation/templates/modals-hub-template.js`, `modals-entity-template.js`, `modals-combat-template.js`, `src/presentation/controllers/enemy-nivel20-import.js`, `src/presentation/shared/dom.js`
  3. **Vista Encuentro:** `src/presentation/controllers/combat-controls-controller.js`, `inline-forms-controller.js`, `src/presentation/renderers/character-renderer.js`, `turn-status-renderer.js`, `sheet-init-renderer.js`
  4. **Pantalla TV (`player-map.html`):** `player-map.html`, `src/presentation/player-map/camera-controller.js`, `src/styles/features/player-map-overlays-v6.css`
  5. **Guía Móvil PWA (`player.html`):** `player.html`, `src/styles/player/tokens-base.css`, `src/presentation/player-pwa/`
  6. **Sistema de estilos completo (`71` archivos CSS):** `src/styles/main.css`, `src/styles/base/tokens-reset.css`, `src/styles/layout/layout-01..03.css`, `src/styles/components/ui-01..08.css`, `src/styles/features/feature-01..16.css`, `bg3-hotbar.css`, `map-tactical-v2.css`, `map-summary-dock.css`, `map-presets.css`, `map-context-menu.css`, `nivel20-bestiary.css`
- **Objetivo único principal de esta etapa** *(regla `impeccable/distill` + `polish`)*:
  > **Consolidar las 5 superficies de Ronda DM bajo un único lenguaje visual accesible (tokens compartidos, foco visible, contraste WCAG AA/AAA), eliminar colisiones de teclado y bugs de `Enter`/`Esc`, y limpiar el CSS/código legado sin alterar ninguna decisión aprobada en Etapas 1–7.**
- **Skills realmente leídas y scripts ejecutados (con aporte concreto de cada uno):**
  1. `.agents/ui-ux-skills/en/impeccable/reference/distill.md`, `clarify.md`, `audit.md`, `polish.md` — Criterios de pulido transversal sin rediseño encubierto, diferenciación entre deriva de tokens vs defecto local, y política de `prefers-reduced-motion` sin romper estados esenciales.
  2. `.agents/ui-ux-skills/en/ui-ux-pro-max/ui-ux-pro-max/scripts/search.py` (ejecutado ×4: `ux` design tokens/focus/shortcuts, `ux` dark mode accessibility/reduced motion, `ux` keyboard navigation/context menu/modal, `style` dark fantasy tactical tabletop tokens) — Confirmó el requisito de anillo `:focus-visible` ≥ `2px` con contraste `3:1`, respeto a `prefers-reduced-motion` y orden lógico de teclado sin trampas.
  3. `.agents/ui-ux-skills/zh/review-ui-design-zh-en/review-ui-design/SKILL.md` + `references/design-system-quality.md` + **`scripts/contrast.py`** (ejecutado sobre **41 pares reales** + **10 pares adicionales/propuestos**) — Detectó **17 fallos reales de contraste** (en tokens base DM, Popup, tarjetas de 5 mapas preparados, bestiario Nivel20 y bordes de turnos/controles) y verificó los tokens propuestos (`3.08:1–4.32:1` non-text y `7.05:1–16.39:1` AAA en textos).
  4. `.agents/ui-ux-skills/en/vercel-web-design-guidelines/references/command.md` — Checklist de cumplimiento `file:line`: detectó `1` regla `transition: all`, `8` reglas `outline: none/0` sin reemplazo global, falta de `:focus-visible` global y `prefers-reduced-motion` global en el DM, `<select>` sin fondo/color explícitos en Windows dark mode y `10` botones de ícono sin `aria-label`.
  5. `.agents/ui-ux-skills/zh/7viow-ux-skills-zh/skills/7viow-ux-review/SKILL.md` + `references/severity-guide.md` — Clasificación estricta de severidad (**Alta / Media / Baja**) según impacto real en tarea de mesa.
  6. `.agents/ui-ux-skills/es/design-system-skill-es/.claude/skills/yas-audit/SKILL.md` — Puntuación transversal sobre 20 en 5 categorías y separación honesta entre **Comprobado / Hipótesis / No verificado**.
  7. `.agents/skills/clean-architecture/SKILL.md` + **`scripts/verify-standards.py`** — Línea base verificada: `266` archivos, máx. `199` líneas, `0` errores.
- **Tipo de evidencia y alcance:** Inspección directa de todo el código fuente (`266` archivos), escaneo automatizado de selectores CSS, IDs DOM, atajos de teclado, voz/copy y cálculo matemático WCAG con `scripts/contrast.py` (**Comprobado**). La sensación visual final en Chrome (Notebook + TV + Celular) queda como **No verificado** hasta la validación post-implementación.

---

## 1. Puntuación de Salud Transversal (`yas-audit` · Pre-Pulido Etapa 8)

| # | Categoría | Puntaje | Hallazgo clave comprobado |
| :--- | :--- | :---: | :--- |
| 1 | Sistema de diseño unificado (tokens, bordes, radios, foco, dark mode) | **2/4** | Existen 3 paletas casi iguales pero desincronizadas (`tokens-reset.css`, `player/tokens-base.css`, `popup.css` hardcoded); el DM carece de `:focus-visible` global, `prefers-reduced-motion` global, tokens de radio y estilos explícitos para `<select>` en Windows dark mode. |
| 2 | Contraste WCAG AA/AAA transversal (`contrast.py`) | **2/4** | Los textos principales y componentes nuevos (menú clic derecho, flecha de alcance, leyenda de estado) alcanzan AAA (`7.4:1–16.4:1`), pero **17 combinaciones fallan** por bordes oscuros heredados (`1.37:1–2.30:1` en `--border`, `--border-strong`, tarjetas de 5 mapas preparados, bestiario Nivel20, Popup y filas de turnos). |
| 3 | Atajos de teclado, `Esc` y flujo sin colisiones | **1/4** | **Bug activo:** pulsar `Enter` en el buscador del Bestiario Nivel20 envía y cierra el modal; **`Ctrl+T` / `Ctrl+F` / `Ctrl+0`** en TV y DM se secuestran por faltar chequeo de modificadores; **7 listeners de `Esc`** disparan en cascada cerrando varias capas a la vez; chuleta de atajos incompleta. |
| 4 | Higiene de código, CSS legado e integridad de IDs DOM | **2/4** | Hay **~170 selectores CSS muertos** repartidos en `ui-01..06.css`, `feature-01..15.css`, `layout-01..02.css`, `bg3-hotbar.css` y `map-tactical-v2.css`, **2 módulos JS huérfanos** (`dm-map-summary-dock.js`, `initiative-rules.js`) y **9 referencias DOM muertas** en el DM (`0` en TV, PWA y Popup). |
| 5 | Accesibilidad ARIA y consistencia de voz rioplatense | **2/4** | `0` imágenes sin `alt`, pero quedan `8` botones de ícono/abreviados sin `aria-label` (ej. lupa `🔍` del bestiario, `↑/↓` de iniciativa), `59` apariciones de tuteo mezcladas con voseo en la UI del DM y el título `Ronda 2.0` heredado en `index.html`. |
| **Total** | | **9/20** | **Banda: Pobre-Aceptable en consistencia sistémica — Cada pantalla individual mejoró enormemente en Etapas 1–7, pero el cierre transversal requiere unificar tokens/foco/contraste, blindar el teclado y podar el código legado.** |

---

## 2. Inventario Transversal de las 5 Superficies

| Superficie | Estado tras Etapas 1–7 | Brechas comprobadas para Etapa 8 | Acción propuesta |
| :--- | :--- | :--- | :--- |
| **1. Popup de extensión** (`popup.html/css/js`) | Flujo 2 pantallas y ventanas desacoplables listo | Colores 100% hardcodeados; 2 bordes `< 3.0:1` (`.head` `1.43:1`, `.mini-pill` `1.89:1`); 1 texto en tuteo (`Abre una ficha…`) | Sincronizar tokens con la paleta oficial, subir bordes a AA y unificar voseo |
| **2. Mapa Táctico DM + Shell** (`index.html`, `sidepanel.html`) | 3 columnas, Preparar mapa, paredes, Mazmorra, 5 mapas, clic derecho, flecha, Bestiario Nivel20 | Bug `Enter` en buscador Bestiario; cascada `Esc` en 7 listeners; faltan guardas `Ctrl/Alt/Meta`; 12 bordes `< 3.0:1` (5 mapas, bestiario, turnos, tokens base); `outline: none` en 8 reglas; `transition: all` en `bg3-hotbar.css`; `index.html` dice `Ronda 2.0` | Coordinador central de atajos/Esc, fix `Enter` Bestiario, tokens unificados + `:focus-visible` + `prefers-reduced-motion` + `<select>` dark, chuleta actualizada |
| **3. Vista Encuentro** (`#encounterView`) | 3 columnas + pestañas + ventana flotante | 5 referencias DOM muertas (`#turnGuide*`, `#exportPortraitBtn`, `#manageFeatures`), botones `↑/↓` sin `aria-label`, textos de ataque/swap en tuteo | Limpiar dead code (`renderTurnGuide`, referencias muertas), añadir `aria-label`, unificar voz rioplatense |
| **4. Pantalla TV** (`player-map.html`) | Full-bleed, HUD auto-ocultable, toast turno, leyenda íconos, dados 3D | `camera-controller.js:130-137` secuestra `Ctrl+T` / `Ctrl+F` / `Ctrl+0` / `Ctrl++`/`-` al no ignorar modificadores | Ignorar `ctrlKey/metaKey/altKey` en atajos del TV y heredar tokens unificados |
| **5. Guía Móvil PWA** (`player.html`) | 3 pestañas, dados físicos + 3D en TV, planificación fuera de turno | Ya tiene `0` IDs rotos y `19/19` contraste PASS; solo 1 cadena en tuteo (`Usa tu acción adicional…`) y alinear tokens exactos con DM | Ajustar copy puntual y mantener paridad 1:1 de tokens |

---

## 3. Anotaciones y Hallazgos Detallados (Evidencia + Severidad)

> **Estado (`yas-audit`):** `Comprobado` · `Hipótesis` · `No verificado`  
> **Severidad (`7viow-ux-review`):** `Alta` · `Media` · `Baja`

### [E8-01] Bug real al buscar en el Bestiario Nivel20 con `Enter`, secuestro de atajos del navegador (`Ctrl+T`/`Ctrl+F`/`Ctrl+0`) y cascada de `Esc`
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:**
  - **Bug `Enter` Bestiario:** `src/presentation/controllers/enemy-nivel20-import.js:163-165` escucha `Enter` en `#enemyNivel20Url` (`loadBestiaryPage(1)`) sin llamar a `e.stopPropagation()`, mientras `src/presentation/shared/dom.js:50-60` en el `<dialog id="combatantDialog">` padre captura el mismo `Enter` y dispara `#saveEnemy` (`[data-primary-submit]` en `modals-entity-template.js:75`), enviando y cerrando el modal antes de poder elegir la criatura.
  - **Secuestro de atajos del navegador:** Ninguno de los 3 listeners globales de atajos comprueba `e.ctrlKey || e.metaKey || e.altKey`:
    - `src/presentation/player-map/camera-controller.js:130-137`: `Ctrl+T` (nueva pestaña), `Ctrl+F` (buscar) y `Ctrl+0` llaman a `e.preventDefault()` y operan la pantalla TV.
    - `src/presentation/controllers/navigation-controller.js:104-116`: `Ctrl+1`, `Ctrl+2`, `Alt+M` cambian de vista o abren el menú lateral.
    - `src/presentation/map/dm-map-prep-controller.js:102-115`: `Ctrl++`, `Ctrl+-`, `Ctrl+0` hacen zoom en el mapa además del zoom del navegador.
  - **Cascada de `Escape` (7 listeners independientes sin prioridad ni `stopPropagation`):** `dom.js:11` (capture), `dm-map-context-menu.js:71`, `dm-map-pin-pick.js:150`, `dm-map-reserve-drag.js:38`, `navigation-controller.js:105`, `dm-map-prep-controller.js:104`, `dm-map-pointer-tools.js:168`, además de los formularios inline (`inline-forms-controller.js:34,62`, `dm-map-bg-editor.js:166`, `dm-map-marker-inline.js:73`). Al pulsar `Esc` con un menú o formulario inline abierto sobre una herramienta activa (ej. Paredes o Regla), se cierran varias capas simultáneamente.
  - **Chuleta desactualizada:** `src/presentation/templates/modals-hub-template.js:122-129` solo muestra 6 teclas (`1`, `2`, `M`, `[ / ]`, `0`, `Esc`) y omite zoom (`+`/`−`), cierre de paredes (`Enter` / `Clic der.`), menú táctico (`Clic der.`) y atajos del TV (`F`, `T`, `0`, `+`/`−`).
- **Flujo afectado:** `DM busca monstruo en Nivel20 + Enter → modal se cierra sin elegir criatura` · `DM cancela menú o trazo con Esc → pierde la herramienta activa de golpe` · `DM usa Ctrl+T o Ctrl+0 en TV → Chrome queda bloqueado`.
- **Reparación mínima recomendada:** Crear un coordinador único y ordenado de atajos/Escape para el DM (`keyboard-shortcuts-controller.js`) con pila de prioridad estricta de 1 capa por `Esc` (`Menú clic derecho → Modo elegir objetivo/ubicar reserva → Formulario inline → Dialog/Drawer/Popover → Menú lateral → Preparar mapa → Trazo de pared → Salir de herramienta`), bloquear todos los atajos con `ctrlKey/metaKey/altKey` o foco editable (`INPUT/TEXTAREA/SELECT/contentEditable`), aislar `Enter` en el buscador Nivel20 (`stopPropagation` + `data-enter-next`), y actualizar la chuleta en `? Guía y Atajos`.

### [E8-02] 17 fallos de contraste WCAG non-text (`< 3.0:1`) y deriva de tokens entre DM, Popup y PWA
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia medida con `scripts/contrast.py` (41 pares base + 10 adicionales):**
  - **Tokens globales DM (`src/styles/base/tokens-reset.css:7-9`):**
    - `--border` (`#2b3028` sobre `--bg #10130f`): **`1.39:1` (FAIL non-text)**
    - `--border-strong` (`#41493a` sobre `--bg #10130f`): **`2.00:1` (FAIL)** y sobre `--panel #171b16`: **`1.86:1` (FAIL)**
    - `.brand-mark` borde (`#536243` sobre `#121510`): **`2.80:1` (FAIL)**
    - `--muted` (`#989f91` sobre `--panel2 #1c211a`): `6.01:1` (PASS AA, por debajo de los `7.05:1` AAA que ya usa la PWA con `#a4ad9d`).
  - **5 Mapas Preparados (`src/styles/features/map-presets.css:5,36,56`):**
    - `.map-presets-strip` borde (`#2b3326` sobre `#141813`): **`1.37:1` (FAIL)**
    - `.map-preset-card` borde (`#495641` sobre `#141813`): **`2.30:1` (FAIL)**
    - `.map-preset-thumb` borde (`#3c4735` sobre `#131712`): **`1.85:1` (FAIL)**
  - **Bestiario Nivel20 (`src/styles/features/nivel20-bestiary.css:6,37`):**
    - `.n20-creature-bar` borde (`#44563b` sobre `#171b16`): **`2.19:1` (FAIL)**
    - `.n20-bestiary-item` borde (`#2b3426` sobre `#141a12`): **`1.37:1` (FAIL)**
  - **Popup (`src/extension/popup/popup.css:26,75`):**
    - `.head` borde (`#2b3327` sobre `#10130f`): **`1.43:1` (FAIL)**
    - `.mini-pill` borde (`#3c4635` sobre `#10130f`): **`1.89:1` (FAIL)**
  - **Columna de Turnos DM (`src/styles/features/map-turns-v3.css`):**
    - `.turn-row` borde (`#2c3427` sobre `#141713`): **`1.40:1` (FAIL)**
  - **Componentes recientes verificados PASS AAA (conservar):** Menú clic derecho (`3.56:1` borde, `7.40:1–14.80:1` textos), Flecha de alcance y etiquetas de metros (`13.79:1–16.39:1`), Leyenda contextual de íconos (`3.24:1–3.51:1` borde, `14.92:1` texto), Textos del Bestiario Nivel20 (`7.16:1–12.26:1`), Textos de 5 Mapas Preparados (`6.57:1–14.85:1`).
- **Reparación mínima recomendada:** Unificar la fuente de verdad de tokens semánticos (`--bg`, `--panel`, `--panel2`, `--panel3`, `--border: #5e6b54` [`3.08:1–3.30:1`], `--border-strong: #78886c` [`4.32:1`], `--border-subtle: #2f3829` solo para separadores decorativos, `--muted: #a4ad9d` [`7.05:1` AAA], `--text: #eceee4`, `--focus-ring`, radios `--radius-sm/md/lg/pill`) en `tokens-reset.css`, sincronizarlos en `player/tokens-base.css` y `popup.css`, y actualizar las tarjetas/controles de `map-presets.css`, `nivel20-bestiary.css` y `map-turns-v3.css`.

### [E8-03] Brechas de accesibilidad global (`vercel-web-design-guidelines` `file:line`): foco visible, movimiento reducido, `<select>` Windows dark y ARIA
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia (`file:line`):**
  - `src/styles/base/tokens-reset.css` — Falta `:focus-visible` global, falta `@media (prefers-reduced-motion: reduce)` global y faltan `background-color` + `color` explícitos en `select` / `select option` (en Windows Chrome los desplegables nativos muestran fondo blanco si no se declaran explícitamente).
  - **8 reglas `outline: none/0` sin reemplazo `:focus-visible`:**
    - `src/styles/components/ui-08.css:80,158`
    - `src/styles/features/feature-01.css:35,121`
    - `src/styles/features/feature-02.css:105`
    - `src/styles/features/feature-09.css:103`
    - `src/styles/features/feature-15.css:76`
    - `src/styles/features/map-context-menu.css:65` *(aquí reemplaza con border/background, pero merece mantener anillo claro)*
  - **1 regla `transition: all`:** `src/styles/features/bg3-hotbar.css:18` (`transition: all 0.15s;`).
  - **Botones de ícono / abreviados sin `aria-label`:**
    - `src/presentation/templates/modals-entity-template.js:25` — `#importEnemyNivel20Btn` (`🔍`) sin `aria-label`.
    - `src/presentation/renderers/sheet-init-renderer.js:100` — botones `↑` y `↓` solo tienen `title`, sin `aria-label`.
    - `src/presentation/templates/modals-combat-template.js:27,66-69` — presets numéricos `5` / `1,5 m`… sin `aria-label` descriptivo opcional.
  - **Falta `tabular-nums`** en contadores numéricos de `map-presets.css`, `nivel20-bestiary.css` (`.n20-cr`, `.n20-bestiary-pager`) y `map-context-menu.css` (`.map-pick-arrow-label`).
  - `index.html:7` — `<title>Ronda 2.0 — Mapa Táctico y Panel DM · D&amp;D 2024</title>` conserva el número de versión viejo `2.0`.
- **Reparación mínima recomendada:** Añadir `:focus-visible` global (`2px solid var(--green); outline-offset: 2px`), `prefers-reduced-motion` global en `tokens-reset.css` (preservando transiciones de estado esenciales o reduciéndolas limpiamente), `select, select option` oscuros, reemplazar las `outline: 0` heredadas, eliminar `transition: all`, añadir los `aria-label` faltantes y limpiar el título de `index.html`.

### [E8-04] CSS legado muerto (~170 selectores sin uso), 2 archivos JS huérfanos y 9 referencias DOM muertas en el DM
- **Estado:** Comprobado · **Severidad:** Media
- **Evidencia:**
  - **Archivos JS 100% huérfanos (0 imports en todo el repo):**
    - `src/presentation/map/dm-map-summary-dock.js` — Módulo de Etapa pre-2, causante de **4 de las 9 referencias DOM inexistentes** (`#mapCharSummaryDock`, `#mapSideTabSummary`, `#mapSideTabTools`, `#mapToolsSidePane`).
    - `src/domain/combat/initiative-rules.js` — Reglas duplicadas sin ningún importador.
  - **Referencias DOM muertas en código activo (5 restantes):**
    - `src/presentation/renderers/turn-status-renderer.js:21-94` (`renderTurnGuide` consulta `#turnGuideStatus`, `#turnGuideText`, `#turnGuideChips`, eliminados en Etapa 3, y nunca renderiza nada).
    - `src/presentation/controllers/combat-controls-controller.js:70,73` y `src/presentation/renderers/character-renderer.js:77` (`#exportPortraitBtn` y `#manageFeatures`, eliminados en Etapa 3).
  - **CSS muerto y solapado en la cadena de 53 `@import` de `src/styles/main.css`:**
    - `src/styles/components/ui-06.css` (`172L`): **28/31 selectores muertos** (solo 3 siguen vivos: `.enemy-defeated`, `.enemy-defeated input`, `.empty-targets`).
    - `src/styles/features/feature-06.css` (`170L`): **19/26 selectores muertos** (viejo popup 2D de dados `.animated-die`, `.die-face`).
    - `src/styles/features/bg3-hotbar.css` (`136L`): **30/59 selectores muertos** (`.bg3-hotbar`, `.topbar`, `.map-sidepanel`, `.map-quick-top-bar`).
    - `src/styles/features/map-tactical-v2.css` (`95L`): **26/51 selectores muertos** (`.map-setup-drawer`, `.map-combat-hud`, `.hud-turn-row`).
    - `src/styles/components/ui-05.css` (`174L`): **14/27 selectores muertos** (`.standard-actions-box`, `.passive-group`, `.log-entry`).
    - `src/styles/layout/layout-01.css` (`175L`): **10/28 selectores muertos** (`.user-row`, `.topbar`).
    - `src/styles/components/ui-01.css` (`172L`): **10/27 selectores muertos** (`.head-btn-group`, `.section-head`, `.action-heading`).
    - Además `ui-02..04.css`, `ui-07.css`, `layout-02.css`, `feature-01..05.css`, `feature-08..15.css` y `map-summary-dock.css` acumulan **~40 selectores muertos adicionales** y reglas de `.app-shell` / `.sidebar` en `tokens-reset.css:79-96` que `shell-drawer.css` pisa completamente.
- **Reparación mínima recomendada:** Eliminar los 2 módulos JS huérfanos, limpiar `renderTurnGuide` y las 5 referencias DOM muertas (dejando **0 IDs rotos en las 5 superficies**), y podar los selectores CSS muertos/duplicados (reubicando las 3 reglas vivas de `ui-06.css` para eliminar el archivo completo y compactando `feature-06.css`, `bg3-hotbar.css`, `map-tactical-v2.css`, `layout-01.css`, `ui-01..05.css`).

### [E8-05] Mezcla de tuteo y voseo en la UI del DM y el Popup (59 apariciones)
- **Estado:** Comprobado · **Severidad:** Baja
- **Evidencia:**
  - En Etapas 6 y 7 (TV, PWA y ajustes recientes del DM) se consolidó el **español rioplatense natural** (*tocá, clicá, buscá, elegí, arrastrá, pulsá*), pero en textos más antiguos del DM y del Popup todavía convive el tuteo:
    - `src/extension/popup/popup.js:125` (*«Abre una ficha…»*)
    - `src/presentation/controllers/action-modal-configurator.js:59,60,73,79,92,103,109,131,139,152` (*«Anota…», «Elige…», «Puedes…»*)
    - `src/presentation/controllers/inline-forms-controller.js:9,40` (*«Escribe…»*)
    - `src/presentation/controllers/navigation-controller.js:95` + `initiative-renderer.js:16` + `dm-map-turns-panel.js:16` (*«Haz clic…»*)
    - `src/presentation/templates/modals-hub-template.js:48,95,110,114,119` (*«Trae…», «Guarda…», «Abre…», «Anota…», «tienes…»*)
    - `src/presentation/templates/map-workspace-template.js:11-14,41` + `map-toolbar-template.js:105,173` (*«Arrastra…», «Usa…», «Guarda…»*)
    - `src/presentation/player-pwa/turn-bonus-builder.js:66` (*«Usa tu acción adicional…»*)
- **Reparación mínima recomendada:** Unificar los textos de interfaz visibles (títulos, ayudas, toasts, placeholders y etiquetas de botones) a una voz rioplatense limpia y consistente, dejando sin tocar nombres propios de reglas/rasgos de D&D 2024.

---

## 4. Propuesta de Destilación y Consolidación en 3 Niveles (`impeccable/distill`)

### Nivel 0 — SIEMPRE VISIBLE / SISTEMA BASE (Transversal a las 5 superficies)
1. **Un solo sistema de tokens** (`src/styles/base/tokens-reset.css` sincronizado con `player/tokens-base.css` y `popup.css`): misma paleta dark-fantasy OLED (`#10130f` → `#242b20`), mismos bordes AA (`--border: #5e6b54`, `--border-strong: #78886c`, `--border-subtle` solo decorativo), mismo texto secundario AAA (`--muted: #a4ad9d`), radios unificados (`--radius-sm/md/lg/pill`), `:focus-visible` global (`2px`), `prefers-reduced-motion` global, `color-scheme: dark`, `tabular-nums` y `<select>` oscuros en Windows.
2. **Teclado predecible sin colisiones:** 1 coordinador central en el DM con `Esc` paso a paso (cierra solo la capa superior), sin secuestrar `Ctrl/Alt/Meta` en DM ni TV, y `Enter` en el buscador del Bestiario buscando sin cerrar el modal.

### Nivel 1 — BAJO DEMANDA (Ayuda y descubribilidad sin ruido)
- **Chuleta de atajos actualizada** dentro de `? Guía y Atajos` (y accesible opcionalmente con la tecla `?` si el usuario lo aprueba), agrupada claramente en 3 bloques cortos: *Navegación*, *Mapa y Paredes* y *Pantalla TV*.
- **Atajos rápidos opcionales del DM** (si el usuario los quiere sumar, ej. `P` para Preparar mapa, `R` para Regla de distancia, `D` para Modo Mazmorra, `N` o `Espacio` para Siguiente turno) siempre bloqueados mientras se escribe en cualquier campo.

### Nivel 2 — LIMPIEZA ESTRUCTURAL INTERNA (Invisible en pantalla, vital para mantenimiento)
- Podar ~170 selectores CSS muertos (eliminando archivos casi vacíos como `ui-06.css` tras mover sus 3 reglas activas), borrar los 2 módulos JS huérfanos (`dm-map-summary-dock.js`, `initiative-rules.js`), limpiar las 5 referencias DOM muertas (`renderTurnGuide`, `#exportPortraitBtn`, `#manageFeatures`) y normalizar la voz rioplatense en toda la app.

---

## 5. Hallazgos Positivos (Qué Conservar Intacto · `yas-audit` / `review-ui-design`)

1. **Identidad dark-fantasy muy coherente en texto principal:** los nuevos componentes de Etapas 6 y 7 (menú de clic derecho, flecha de alcance con etiquetas de metros, leyenda contextual de íconos, toast de turno en TV, tarjetas móviles) alcanzan **`7.4:1–16.4:1` (WCAG AAA)** sin sacrificar atmósfera.
2. **Arquitectura modular sólida (`266` archivos, todos ≤ `199` líneas, `0` errores en `verify-standards.py`):** la separación `data → domain → application → presentation / extension + infrastructure` permitió crecer con Paredes, Modo Mazmorra, 5 Mapas y Bestiario Nivel20 sin romper límites.
3. **Integridad DOM perfecta en 3 de las 4 superficies:** `0` IDs faltantes en TV (`player-map.html`), `0` en Guía Móvil (`player.html`) y `0` en Popup de extensión (`popup.html`), además de `0` imágenes sin `alt` y `0` puntos suspensivos ASCII (`...`) en toda la app.

---

## 6. Hipótesis y Aspectos No Verificados (`yas-audit`)

- **Hipótesis 1:** Subir `--border` de `#2b3028` a `#5e6b54` para controles interactivos (conservando `#2f3829` solo para divisores internos decorativos) mejorará la legibilidad de botones, inputs y tarjetas con luz de ambiente en mesa sin que la pantalla se vea "chillona" ni pierda su tono oscuro. *Cómo verificar:* prueba visual en Chrome en Notebook y TV.
- **Hipótesis 2:** Hacer que `Esc` cierre siempre una sola capa por vez eliminará la frustración de perder el modo Paredes o el panel de Preparar mapa al cancelar un menú contextual o un campo de texto. *Cómo verificar:* flujo completo en Chrome (`Paredes → clic derecho → Esc → seguir trazando`).
- **No verificado:** Renderizado real de `<select>` nativos en Windows 11 Chrome con `color-scheme: dark` y contraste visual final de bordes en TV a 2 metros — pendiente de validación en Chrome tras implementar.

---

## 7. Criterios de Aceptación para Cierre de Etapa 8 (y del Overhaul)

- [x] Aprobación del usuario sobre las decisiones de la Sección 8.
- [x] Sistema de diseño unificado en `tokens-reset.css`, `player/tokens-base.css` y `popup.css` (tokens de color/borde/radio, `:focus-visible`, `prefers-reduced-motion`, `<select>` oscuro, `tabular-nums`, sin `transition: all` ni `outline: none` huérfanos).
- [x] Re-verificación con `scripts/contrast.py`: **27/27 PASS · 0 fallos WCAG AA / non-text** en todos los pares auditados (tokens DM, Popup, 5 Mapas Preparados, Bestiario Nivel20, Menú clic derecho, Flecha de alcance, Leyenda y Turnos).
- [x] Coordinador unificado de atajos/Escape sin colisiones (`Enter` en Bestiario arreglado, sin secuestrar `Ctrl/Alt/Meta` en DM ni TV, `Esc` capa por capa, nuevos atajos `P`/`R`/`D`/`?`) + chuleta de atajos actualizada.
- [x] Limpieza de CSS muerto y módulos/IDs huérfanos verificada: **0 IDs DOM faltantes en las 5 superficies**, **0 JS huérfanos** y **0 botones de ícono sin `aria-label`**.
- [x] Voz rioplatense coherente y `index.html` sin versión `2.0` vieja en el título.
- [x] `python .agents/skills/clean-architecture/scripts/verify-standards.py` sale con código `0` (`264` archivos, máx. `199` líneas, `0` errores).
- [x] `docs/ui-audit/BITACORA-OVERHAUL.md` actualizada marcando Etapa 8 y el Overhaul completo.

---

## 8. Decisiones Clave para Alinear con el Usuario (Antes de Editar Código)

1. **Intensidad de los bordes en botones, campos y tarjetas oscuras:**
   - *(Recomendado)* **Bordes más nítidos solo en botones, recuadros y tarjetas interactivas (líneas suaves en separadores decorativos)** — cumple el estándar de contraste y se lee perfecto con luz de mesa, manteniendo el estilo sobrio oscuro.
   - **Subir el brillo de todos los bordes y separadores por igual** — máxima nitidez en cada caja y separador, aunque la interfaz se ve un poco más marcada.
2. **Atajos rápidos de teclado para el Director de Juego en el mapa:**
   - *(Recomendado)* **Arreglar todas las colisiones y sumar 4 atajos de mesa: `P` (Preparar mapa), `R` (Regla), `D` (Modo Mazmorra) y `?` (Guía de atajos)** — todo desactivado automáticamente al escribir y sin pisar atajos de Chrome.
   - **Solo arreglar las colisiones y dejar las teclas que ya existen** (`1`, `2`, `M`, `[ / ]`, `0`, `+ / −`, `Enter`, `Esc` y TV `F`, `T`, `0`, `+ / −`).
3. **Limpieza de estilos y código viejo acumulado de versiones anteriores:**
   - *(Recomendado)* **Limpieza profunda y segura:** borrar los 2 archivos en desuso, quitar estilos muertos heredados y unificar el trato en español rioplatense sin cambiar nada aprobado en Etapas 1–7.
   - **Limpieza conservadora:** tocar únicamente lo que arregla contraste, foco y fallos reales.

---

## 9. Decisiones Confirmadas del Usuario y Cierre de Etapa 8 (2026-11-30)

- **Decisión 1 (Sistema unificado con bordes AA en controles y líneas suaves en divisores):** Se unificaron los tokens en `tokens-reset.css`, `player/tokens-base.css` y `popup.css` (`--border: #5e6b54`, `--border-strong: #78886c`, `--border-subtle: #2f3829` solo decorativo, `--muted: #a4ad9d`, `--text: #eceee4`, `--focus-ring: #bad28b`, radios `--radius-sm/md/lg/pill`), con `:focus-visible` global (`2px`), `prefers-reduced-motion` global, `<select>` oscuro en Windows, `tabular-nums`, `0` reglas `transition: all` y `0` reglas `outline: none/0`.
- **Decisión 2 (Coordinador único de teclado + 4 atajos de mesa `P`, `R`, `D`, `?`):** Se creó `src/presentation/controllers/keyboard-shortcuts-controller.js` con pila estricta de `Esc` (cierra exactamente 1 capa por pulsación: menú clic derecho → modo objetivo → ubicar reserva → formulario inline → modal/drawer/popover → sidebar → Preparar mapa → trazo de pared → salir de herramienta), bloqueo de modificadores `Ctrl/Meta/Alt` en DM y TV (sin secuestrar `Ctrl+T`/`Ctrl+F`/`Ctrl+0`), arreglo del bug de `Enter` en el buscador del Bestiario Nivel20 y chuleta actualizada en `? Guía y Atajos`.
- **Decisión 3 (Limpieza profunda segura + voz rioplatense):** Se eliminaron `dm-map-summary-dock.js`, `initiative-rules.js` y `ui-06.css` (migrando sus 3 reglas vivas a `ui-05.css`), se limpió `renderTurnGuide()` y los 5 IDs muertos restantes, se podaron ~170 selectores CSS muertos (`ui-01.css`, `ui-05.css`, `layout-01.css`, `feature-01/02/06/09/15.css`, `bg3-hotbar.css`, `map-tactical-v2.css`), se completaron los `aria-label` faltantes, se unificó el voseo rioplatense, se limpió `index.html` y se actualizó `player-sw.js` a `ronda-player-v9`.
- **Verificación final:**
  - `python .agents/skills/clean-architecture/scripts/verify-standards.py` → **PASSED** (`264` archivos, máx. `199` líneas, `0` errores).
  - Contraste WCAG vía `scripts/contrast.py` → **27/27 PASS, 0 FAIL** (`3.08:1–4.32:1` non-text en bordes interactivos; `7.05:1–16.39:1` AAA en textos).
  - Integridad DOM en las 5 superficies → **0 IDs faltantes** (`457` DM + `31` TV + `142` PWA + `20` Popup), **0 JS huérfanos**, **0 botones de ícono sin `aria-label`**, **0 `transition: all`**, **0 `outline: none`**.
