# Auditoría UI/UX — Etapa 2: Mapa Táctico DM (`#mapView`)

- **Etapa:** Etapa 2 de 8
- **Fecha:** 2026-11-28
- **Contexto físico confirmado:** DM con **notebook personal + TV de mesa (2 pantallas)**. Jugadores con **hojas físicas, celulares (PWA) y dados físicos**.
- **Superficies y archivos auditados:**
  - Templates: `src/presentation/templates/map-toolbar-template.js`, `src/presentation/templates/map-workspace-template.js`, `src/presentation/templates/shell-template.js`
  - Controladores y Renderers del Mapa DM: `src/presentation/map/dm-map-controller.js`, `dm-map-renderer.js`, `dm-map-combat-bar.js`, `dm-map-combat-chips.js`, `dm-map-summary-dock.js`, `dm-map-action-dock.js`, `dm-map-spell-dock.js`, `dm-map-roster-renderer.js`, `dm-map-reserve-renderer.js`, `dm-map-viewport.js`, `dm-map-pointer-tools.js`
  - Iniciativa y referencia TV: `src/presentation/renderers/initiative-renderer.js`, `src/presentation/player-map/turns-sidebar-renderer.js`
  - Estilos: `src/styles/features/bg3-hotbar.css`, `map-tactical-v2.css`, `map-summary-dock.css`, `feature-06.css`, `feature-07.css`, `feature-10.css`, `src/styles/layout/layout-02.css`, `shell-drawer.css`, `src/styles/base/tokens-reset.css`
- **Objetivo único principal de esta vista** *(regla `impeccable/distill`)*:
  > **Dirigir el turno de combate en vivo sobre el máximo espacio real del mapa, con el actor actual a la izquierda, el orden de turnos a la derecha y toda la preparación de escena fuera del camino.**
- **Skills leídas y scripts ejecutados (con evidencia real):**
  1. `en/impeccable/reference/distill.md` y `clarify.md` (lectura completa)
  2. `en/ui-ux-pro-max/ui-ux-pro-max/scripts/search.py` (ejecutado ×3: `ux` dense layout/sidebar, `ux` map canvas/progressive disclosure, `ux` drawer/keyboard, `style` gaming dark HUD/data-dense dashboard)
  3. `en/jakubkrehel-design-skills/skills/better-layout/SKILL.md` (lectura completa)
  4. `en/vercel-web-design-guidelines/SKILL.md` + `references/command.md` (lectura completa + revisión `file:line`)
  5. `zh/review-ui-design-zh-en/review-ui-design/SKILL.md` + `references/interaction-quality.md` + **`scripts/contrast.py`** (ejecutado sobre 8 pares reales de tokens CSS)
  6. `zh/7viow-ux-skills-zh/skills/7viow-ux-review/SKILL.md` + `references/severity-guide.md` (lectura completa)
  7. `es/design-system-skill-es/.claude/skills/yas-audit/SKILL.md` (lectura completa)
- **Tipo de evidencia y alcance:** Inspección directa de código fuente, DOM generado, reglas CSS y cálculo matemático de contraste WCAG vía `scripts/contrast.py` (**Comprobado**). El renderizado en vivo en Chrome en la notebook física del usuario queda marcado como **No verificado** hasta la prueba post-implementación.

---

## 1. Puntuación de Salud Actual (`yas-audit` · Pre-Rediseño Etapa 2)

| # | Categoría | Puntaje | Hallazgo clave comprobado |
| :--- | :--- | :---: | :--- |
| 1 | Aprovechamiento real del mapa y layout (`better-layout`) | **1/4** | En notebook (`1280×680`–`1366×690`), 4 franjas horizontales fijas (`initiative-strip`, `map-quick-top-bar`, `map-setup-drawer`, `bg3-hotbar`) consumen `~280–340px` verticales y dejan el mapa en `~430–458px` con scroll vertical de página. |
| 2 | Densidad y destilación (`impeccable/distill`) | **1/4** | Hay **58+ controles** distribuidos en 5 zonas; los datos del actor activo (nombre, PG, CA, ficha) y botones clave (`Pantalla Jugadores`, `Fin de turno`, `+ Enemigo`, `Pin libre`) se duplican entre 2× y 3×. |
| 3 | Separación Preparación vs. Combate en vivo | **1/4** | Abrir `<details class="map-setup-drawer">` empuja todo el tablero `+240–340px` hacia abajo; herramientas de combate en vivo (`Zoom`, `Centrar`, `Medir`) están enterradas junto a configuración de escena, y `Reserva y Pines` compite por pestaña con el resumen del PJ. |
| 4 | Claridad de microcopy y accesibilidad (`clarify`, `vercel`, `contrast.py`) | **2/4** | Contraste principal bueno (`14.24:1`), pero `.econ-pill.spent` falla AA (`3.74:1`), `--border` sobre `--panel` es `1.29:1` (< 3:1), `.sum-use-row button` mide `22×22px` (< 24px), `#mapViewport` carece de `role="region"`/`aria-label`, y múltiples inputs/iconos carecen de etiquetas accesibles. |
| 5 | Flujo táctico y estado en vivo (`7viow`, `review-ui-design`) | **3/4** | El dock flotante de resolución (`#mapActionDock`), los anillos SVG de alcance/movimiento y la píldora `En vivo / Preparación DM` son sólidos, pero el DM no ve de un vistazo la lista vertical completa de turnos con PG/CA/barra/iniciativa/estados junto al mapa. |
| **Total** | | **8/20** | **Banda: Pobre — Requiere reestructuración del layout a 3 columnas y separación de modos antes de pulir detalles.** |

---

## 2. Inventario Actual de Controles Visibles en `#mapView`

| Zona / Bloque actual | Archivo fuente | Espacio aproximado en notebook | Controles | ¿Indispensable en Nivel 0? | Destino propuesto |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Tira superior `.initiative-strip`** | `shell-template.js#L101-L113` | `~64px` alto × 100% ancho | 4 + N chips | **No en Mapa** (se duplica con columna derecha) | Ocultar en `#mapView` (mantener en `#encounterView`); migrar turnos y controles a **Columna Derecha** |
| **Barra rápida `.map-quick-top-bar`** | `map-toolbar-template.js#L4-L15` | `~38px` alto | 3 (`Compartir`, `Pantalla Jugadores`, `Opacidad cuadrícula`) | Parcial (solo `TV En vivo/Pausa` es Nivel 0) | Integrar pill compacta `📺 TV` + botón `⚙ Preparar mapa` en cabecera mínima/flotante; mover opacidad a **Preparar mapa** |
| **Acordeón `.map-setup-drawer`** | `map-toolbar-template.js#L16-L154` | `~40px` cerrado / **`+280–340px` abierto** (empuja el mapa) | **40 controles** (4 toolbars: imagen, pines/escala, luz/niebla, paredes/niebla manual) | **No** (excepto `Zoom +/-`, `Centrar`, `Medir`) | Separar `Zoom/Centrar/Medir` como **controles flotantes del mapa**; mover las 40 opciones a **Drawer superpuesto «Preparar mapa»** (4 pestañas, sin empujar el mapa) |
| **Viewport `.map-viewport`** | `map-workspace-template.js#L3-L38` | `~430–458px` alto (63% viewport) | Canvas + `#mapScaleBar` + `#mapActionDock` (al apuntar) | **Sí — Héroe principal** | Expandir al **máximo ancho central y ~93–97% de altura (`100dvh`)** |
| **Panel lateral derecho `.map-sidepanel`** (`332px`) | `map-workspace-template.js#L40-L86`, `dm-map-summary-dock.js` | `332px` ancho | 2 pestañas + ~25 controles (HP, Temp, Insp, Cans, 6 atributos, usos, buscador, ficha / Reserva, Pines) | Mezclado | **Izquierda (`248px`):** solo datos esenciales del jugador en turno + mov. básicos. **Derecha (`252px`):** lista vertical de turnos. **Preparar mapa:** Reserva y Pines |
| **Barra inferior `.bg3-hotbar`** | `map-workspace-template.js#L89`, `dm-map-combat-bar.js` | **`~135–150px` alto** × 100% ancho | ~26 controles (retrato, 6 gemas, 7 botones dados, 5 pestañas, tiles, `FIN DE TURNO` 96×96, `↺ Turno`, `＋ Enem.`) | **Redundante** tras crear columnas Izq + Der | **Evaluar reemplazo/ocultación** absorbiendo economía + mov. básicos en Columna Izquierda, dados en popover, y `Siguiente turno` en Columna Derecha |

### Presupuesto real de pantalla en notebook (1280×680 / 1366×690 útiles)
- **Hoy:** `.initiative-strip` (`64px`) + `.map-quick-top-bar` (`38px`) + `.map-setup-drawer` (`40px`) + `.bg3-hotbar` (`145px`) + gaps de `.map-view` (`42px`) = **`~329px` de chrome vertical**, dejando el mapa en **`430–458px`** y provocando scroll vertical de página.
- **Propuesto (3 columnas `100dvh`):** sin `initiative-strip` en mapa, sin `bg3-hotbar` fija abajo y con preparación en drawer superpuesto → chrome vertical reducido a **`~12–40px`**, llevando el mapa a **`~620–650px` de alto (+42% más alto visible)** y **`~780–850px` de ancho central** (hasta `~1340px` si se pliegan los laterales).

---

## 3. Hallazgos y Anotaciones Detalladas (Evidencia + Severidad)

> **Escala de estado (`yas-audit`):** `Comprobado` · `Hipótesis` · `No verificado`  
> **Escala de severidad (`7viow-ux-review`):** `Alta` · `Media` · `Baja`

### [E2-01] El mapa pierde ~330px verticales en chrome apilado y obliga a scrollear en notebook
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:** `src/styles/layout/shell-drawer.css#L176-L179`, `src/styles/features/bg3-hotbar.css#L5-L10,L49-L60,L118-L126`, `src/styles/features/feature-06.css#L111-L114`
- **Flujo afectado:** `Abrir Mapa Táctico en notebook → mover token → elegir acción → resolver ataque`
- **Problema:** La vista apila 4 bloques horizontales alrededor del mapa (`initiative-strip` + `map-quick-top-bar` + `map-setup-drawer` + `bg3-hotbar`), sumados a `gap: 14px` en `.map-view`. Como resultado, `.map-viewport` queda limitado a `clamp(430px, calc(100vh - 222px), 900px)` y la suma total excede `720px`, generando scroll vertical en la notebook.
- **Reparación mínima recomendada:** Adoptar un contenedor de mapa `height: 100dvh` (sin scroll de página) con grid de **3 columnas** (`248px | minmax(0, 1fr) | 252px`), liberando toda la altura vertical para el tablero central.

### [E2-02] Duplicación severa de datos del turno activo y acciones primarias en 3 zonas simultáneas
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:**
  - Datos del PJ activo (nombre, PG, CA, botón `📋 Ficha`): duplicados entre `dm-map-combat-bar.js#L45-L75` (abajo) y `dm-map-summary-dock.js#L33-L58,L188-L192` (derecha).
  - Avanzar turno: triplicado entre `#nextTurn` (`shell-template.js#L111`), `.bg3-end-turn-btn` (`dm-map-combat-bar.js#L143-L147`) y `▶ Pasar turno aquí` (`dm-map-summary-dock.js#L47-L49`).
  - `Pantalla Jugadores`: triplicado entre `#openTvFromSidebarBtn` (`shell-template.js#L40`), `#openPlayerMapQuickBtn` (`map-toolbar-template.js#L9`) y `#openPlayerMapBtn` (`map-toolbar-template.js#L129`).
  - `Añadir adversario`: triplicado entre `#addCombatant` (`shell-template.js#L108`), `#mapAddEnemySideBtn` (`map-workspace-template.js#L55`) y `＋ Enem.` (`dm-map-combat-bar.js#L154`).
  - `Añadir pin libre`: duplicado entre `#mapAddMarkerBtn` (`map-toolbar-template.js#L33`) y `#mapAddMarkerSideBtn` (`map-workspace-template.js#L81`).
- **Flujo afectado:** `Ver quién actúa → decidir acción → pasar turno`
- **Problema:** Viola *One primary action per view* (`better-layout`) y *Say it once* (`impeccable/distill`), multiplicando puntos de escaneo visual en cada turno.
- **Reparación mínima recomendada:** Asignar **un único hogar** a cada información: **Izquierda** = jugador en turno + movimientos básicos; **Derecha** = orden vertical de turnos + único botón primario `Siguiente turno`; **Drawer «Preparar mapa»** = escena, niebla, paredes, reserva y pines.

### [E2-03] Abrir las herramientas de preparación del mapa empuja el tablero fuera de la pantalla
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:** `src/presentation/templates/map-toolbar-template.js#L16-L154`, `src/styles/features/map-tactical-v2.css#L2-L9`
- **Flujo afectado:** `Preparar mapa → trazar paredes / pintar niebla / alinear imagen → ver resultado en tablero`
- **Problema:** `<details class="map-setup-drawer">` vive en flujo normal **encima** de `.map-workspace`. Al abrirlo para usar paredes, niebla manual o escala, inserta 3–4 filas `.map-toolbar` (`~240–340px`), empujando el mapa hacia abajo justo cuando el DM necesita verlo completo para dibujar. Además, controles de uso en vivo (`Zoom +/-`, `Centrar`, `Medir`) están escondidos ahí dentro.
- **Reparación mínima recomendada:**
  1. Convertir la preparación en un **Drawer superpuesto (o modo «Preparar mapa»)** con 4 pestañas compactas (`Escena`, `Luz y Niebla`, `Paredes`, `Reserva y Pines`) que no empuja el mapa.
  2. Al activar una herramienta de canvas (`edit-bg`, `wall`, `wall-erase`, `fog-cover`, `fog-reveal`, `measure`), mostrar una **píldora flotante mínima** en la parte superior del viewport (`Herramienta activa · Deshacer · Esc: Salir`) para dibujar con vista despejada.
  3. Sacar `− / 100% / ＋ / Centrar / 📏 Medir` a un mini-cluster flotante en la esquina del viewport (siempre accesible en combate).

### [E2-04] Falta la lista vertical de turnos con resumen escaneable (PG, CA, barra, iniciativa, estados)
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:** `src/presentation/renderers/initiative-renderer.js#L31-L90`, `src/presentation/templates/map-workspace-template.js#L40-L86`
- **Flujo afectado:** `Escanear campo de batalla → comprobar vida/CA/estados del siguiente combatiente → ajustar o pasar turno`
- **Problema:** La tira horizontal superior (`.initiative-strip`) solo muestra avatar, nombre, número de iniciativa y una mini-barra sin cifras de PG, sin CA y sin estados/condiciones, además de truncarse horizontalmente con scroll en combates de >5–6 actores. En cambio, `player-map/turns-sidebar-renderer.js` ya demuestra lo legible que es una columna vertical de tarjetas de turno.
- **Reparación mínima recomendada:** Reemplazar el panel lateral derecho actual en `#mapView` por una **Columna Derecha de Turnos (`244–258px`)** donde cada combatiente muestre en 2 líneas densas (con `tabular-nums`):
  - **Línea 1:** Iniciativa (`#18`), Nombre, indicador de turno activo (`●`) o inspección (`👁`), y badge `CA 16`.
  - **Línea 2:** Barra de vida proporcional + `PG 34/42 (+5T)` + chips compactos de condiciones (`🔥 Furia`, `◎ Conc.`, `Derribado`, `🔒 Oculto` en enemigos).
  - Clic en cualquier tarjeta → centra el mapa en su token e inspecciona/ajusta rápido sin romper el turno activo; pie fijo con botón único **`Siguiente turno →`**.

### [E2-05] El panel del jugador activo mezcla demasiados datos secundarios y deja los movimientos lejos
- **Estado:** Comprobado · **Severidad:** Media
- **Evidencia:** `src/presentation/map/dm-map-summary-dock.js#L60-L186`, `src/presentation/map/dm-map-combat-bar.js#L78-L138`
- **Flujo afectado:** `Comienza turno de PJ → ver recursos disponibles → elegir ataque/conjuro/acción básica`
- **Problema:** Hoy el DM mira el resumen del PJ a la **derecha** (saturado con 6 atributos FUE–CAR, buscador de compendio, botones de cansancio/inspiración/temp) y baja la vista a la **barra inferior** para elegir un ataque o ver si ya gastó su Acción/Adicional/Movimiento.
- **Reparación mínima recomendada:** Mover al **Costado Izquierdo (`240–256px`)** un **Panel Compacto de Turno Activo** estrictamente destilado (`impeccable/distill`):
  1. **Cabecera del actor:** Avatar, Nombre, `PG` + barra + ajuste rápido (`-5 / -1 / +1 / +5`), `CA`, `Vel. restante`, y condiciones activas (con selector `+ Estado`).
  2. **Economía de turno (4 píldoras claras):** `Acción`, `Adicional`, `Reacción`, `Movimiento` (+ indicador `Espacio 1/t` si es lanzador).
  3. **Movimientos básicos disponibles (selector compacto):**
     - **Armas equipadas** (clic → activa anillos de alcance y `#mapActionDock` en el mapa).
     - **Acciones rápidas de clase / adicionales** (Furia, Forma grande, Marca, Acción astuta, etc.).
     - **Pestaña/desplegable compacto** para `Conjuros` y `Estándar` (Correr, Esquivar, Destrabar, Ayudar, Sin armas).
  4. **Pie compacto:** `📋 Ficha completa` (abre modal con los 6 atributos, salvaciones y buscador de compendio) + popover `🎲 Dados 3D`.
  - *Nota de coordinación con Etapa 1:* Al existir el botón flotante `☰` (`#sidebarToggleBtn`, `top: 8px; left: 8px`), integrarlo limpiamente en la esquina superior izquierda de la cabecera del panel izquierdo (o dejar reserva de `44px` en esa cabecera) para que **nunca tape** el nombre ni los controles del actor (`ui-ux-pro-max` / *Fixed Positioning*).

### [E2-06] Hallazgos de Accesibilidad, Contraste WCAG y Microcopy (`vercel`, `review-ui-design`, `clarify`)
- **Estado:** Comprobado · **Severidad:** Media
- **Evidencia comprobada con `scripts/contrast.py` e inspección de código:**
  - **Contraste insuficiente (WCAG AA 4.5:1 / non-text 3.0:1):**
    - `src/styles/features/map-tactical-v2.css#L35`: `.econ-pill.spent` (`#6d7468` sobre `#141713`) → **`3.74:1` (FAIL AA)**. Subir texto a `#8b9484` o superior (`≥ 5.0:1`).
    - `src/styles/base/tokens-reset.css#L6`: `--border` (`#2b3028`) sobre `--panel` (`#171b16`) → **`1.29:1` (FAIL 3.0:1 non-text)** en inputs y botones secundarios. Usar `--border-strong` (`#41493a`) o `#4d5746` para bordes interactivos.
    - *(Verificados OK: `--text` `#e8e9df` sobre `#171b16` = `14.24:1`; `--muted` `#989f91` sobre `#171b16` = `6.39:1`; `--green` sobre `#1b2516` = `9.59:1`; `--gold` sobre `#171b16` = `9.04:1`; `--red` sobre `#2c1916` = `6.56:1`.)*
  - **Área de clic < 24×24px (WCAG 2.2):** `src/styles/features/map-summary-dock.css#L42` — `.sum-use-row button` mide `22×22px`. Aumentar a mínimo `26×26px`.
  - **Canvas de mapa sin semántica ni atajos (`ui-ux-pro-max` Critical/High):** `src/presentation/templates/map-workspace-template.js#L3` — `#mapViewport` carece de `role="region" aria-label="Mapa táctico 2D"` y soporte teclado para zoom (`+`/`-`) y centrado (`0`).
  - **Checklist `vercel-web-design-guidelines` (`file:line`):**
    - `src/styles/base/tokens-reset.css:1` — falta `color-scheme: dark` en `:root` (afecta `<select>` y scrollbars en Windows).
    - `src/styles/features/bg3-hotbar.css:18` — `transition: all 0.15s` (cambiar a propiedades explícitas).
    - `src/styles/features/bg3-hotbar.css:108,125` — transiciones sin `@media (prefers-reduced-motion: reduce)`.
    - `src/styles/features/bg3-hotbar.css:76`, `map-summary-dock.css:11` — valores numéricos de PG/CA/Iniciativa sin `font-variant-numeric: tabular-nums`.
    - `src/presentation/templates/map-toolbar-template.js:72,74,84,90,138,150` — botones de símbolo (`−`, `＋`, `↩`) sin `aria-label`.
    - `src/presentation/map/dm-map-roster-renderer.js:86,158` — `<div class="map-roster-info">` clickeable (debe ser `<button>`).
    - `src/presentation/map/dm-map-summary-dock.js:115,160` y `dm-map-action-dock.js:107,153,159` — `<select>` e `<input>` sin `<label>`/`aria-label` ni `inputmode="numeric"`.
    - `src/presentation/map/dm-map-controller.js:29-41` — `#mapClearBgBtn` elimina la imagen de fondo sin confirmación ni deshacer.
  - **Microcopy (`clarify.md`):** `#mapEmptyHint` (`map-workspace-template.js#L36`) todavía menciona la barra inferior estilo BG3; `Cans.0 -` y `＋ Enem.` son abreviaturas crípticas; el resumen de `<details>` tiene 11 palabras separadas por `·`.

---

## 4. Evaluación Específica: `initiative-strip` y `bg3-hotbar`

*(Regla estricta: no se elimina nada sin confirmación explícita del usuario.)*

| Componente actual | Situación al crear el Layout 3 Columnas | Opciones y Recomendación |
| :--- | :--- | :--- |
| **`initiative-strip` superior** (`shell-template.js#L101`) | Se duplica al 100% con la nueva **Columna Derecha vertical de turnos** y consume `~64px` verticales arriba del mapa. Sigue siendo necesaria en `#encounterView` (Etapa 3). | **Recomendación:** Ocultarla **solo en `#mapView`** vía CSS (`body.bg3-map-mode .initiative-strip { display: none; }`), conservando el DOM y manteniéndola intacta en `#encounterView`. Sus controles (`＋`, `✎ Iniciativas`, `⇄ Intercambiar`, `Siguiente turno →`) pasan a la Columna Derecha. |
| **`bg3-hotbar` inferior** (`map-workspace-template.js#L89`) | Consume `~145px` verticales en toda la base. Su retrato/PG/CA, economía y movimientos básicos pasan a la **Columna Izquierda**, y `FIN DE TURNO` pasa a la **Columna Derecha**. Si queda visible siempre, roba `~22%` de la altura del mapa y duplica la columna izquierda. | **Opción A (Recomendada):** Reemplazarla en `#mapView` absorbiendo sus movimientos, economía y targeting en la Columna Izquierda y un popover compacto `🎲 Dados 3D` (ganancia: `+145px` de alto para el mapa).<br>**Opción B:** Dejarla oculta por defecto con un botón/atajo opcional para desplegarla. |

---

## 5. Propuesta de Destilación en 3 Niveles (`impeccable/distill`)

### Nivel 0 — SIEMPRE VISIBLE (Combate en vivo, sin scroll de página)
1. **Columna Izquierda (`248px`, plegable con `[` o botón `◂`):** **Turno Actual + Movimientos Básicos**
   - Fila superior con reserva limpia para el botón `☰` (Etapa 1) + badge `Ronda N` + indicador si estás inspeccionando a otro actor (`↩ Volver al activo`).
   - **Ficha viva mínima:** Avatar, Nombre, `PG / Máx` + barra + botones rápidos (`-5`, `-1`, `+1`, `+5`), `CA`, `Vel. restante`, chips de condiciones activas + `+ Estado`.
   - **Economía del turno:** 4 píldoras claras (`Acción`, `Adic.`, `Reac.`, `Mov.`) con contraste AA.
   - **Movimientos básicos del turno:**
     - Acceso inmediato a **Armas equipadas** y **Habilidades clave de clase** (clic activa anillos de alcance y `#mapActionDock` sobre el mapa).
     - Conmutador compacto de 3 pestañas (`⚔ Básicos` · `✧ Conjuros` · `📋 Estándar`) para no saturar con 5 filas.
   - **Pie fijo compacto:** `📋 Ficha` (modal completo) · `🎲 Dados` (popover 3D) · `↺ Turno` (restaurar recursos).
2. **Centro (`minmax(0, 1fr)` — Máximo espacio real del tablero):** **Mapa Táctico 2D**
   - Ocupa ~95–100% de la altura útil de la ventana (`calc(100dvh - 12px)`).
   - **Micro-controles flotantes sobre el mapa (sin barras extra):**
     - **Arriba izquierda:** Píldora `📺 TV: En vivo / Pausa` (checkbox) + `⚙ Preparar mapa` (abre drawer superpuesto).
     - **Arriba derecha (o cuando hay herramienta activa):** Píldora contextual de herramienta activa (`🧱 Dibujando paredes · ↩ · Esc: Salir`) + barra de escala `#dmScaleBar`.
     - **Abajo derecha (translúcido):** `−` `100%` `＋` `◎ Centrar` `📏 Medir`.
   - **Dock táctico de ataque/conjuro (`#mapActionDock`):** sigue apareciendo **solo** cuando el DM selecciona un arma/conjuro/ataque sin armas para resolver el golpe.
3. **Columna Derecha (`252px`, plegable con `]` o botón `▸`):** **Lista Vertical de Turnos**
   - **Cabecera compacta:** `TURNOS · R1` + botones icónicos con `aria-label` (`＋` añadir enemigo, `✎` iniciativas, `⇄` intercambiar).
   - **Lista vertical scrolleable de combatientes** (cada fila ~56–64px, `tabular-nums`):
     - Posición/Iniciativa (`18`), Avatar, Nombre, `CA 16`.
     - Barra de PG + `34/42 PG` (`+5T`).
     - Chips de estado/condiciones (`🔥 Furia`, `◎ Conc.`, `Derribado`, `🌑 Oculto` en enemigos).
     - Estado visual claro: borde dorado + etiqueta `TURNO` en el activo; borde azul/sutil en el inspeccionado; atenuado en derrotados.
     - Clic en la fila → centra mapa en su pin y permite inspeccionarlo en la columna izquierda (con botón rápido `↩ Volver al activo`).
   - **Pie fijo (acción primaria única):** Botón **`Siguiente turno →`**.

### Nivel 1 — BAJO DEMANDA (Drawer superpuesto / Popovers, sin empujar el mapa)
- **Drawer flotante «⚙ Preparar mapa»** (se despliega sobre el lateral derecho o izquierdo con `backdrop` opcional o sin bloquear el canvas para poder dibujar/arrastrar):
  - **Pestaña 1 · Escena y Cuadrícula:** Subir imagen, URL, Editar/alinear imagen (`#mapBgEditBar`), Rotar `±90°`, Quitar fondo (con confirmación), Ancho (m), 1 casilla (m), Tamaño/opacidad/color de cuadrícula, Mostrar cuadrícula, Imán, Descontar mov.
  - **Pestaña 2 · Luz y Niebla:** Iluminación ambiental (Día/Penumbra/Noche/Oscuridad), Niebla jugadores, Memoria explorada, Visión PJs, Visión enemigos, Reiniciar memoria, Pintar niebla, Revelar área, Pincel, Deshacer, Limpiar.
  - **Pestaña 3 · Paredes:** Dibujar pared, Borrar pared, Deshacer, Limpiar todas (`contador`).
  - **Pestaña 4 · Reserva y Pines:** Reserva de enemigos (arrastrables directo al mapa; el drawer se vuelve semi-compacto/transparente o anclado para arrastrar cómodamente), Pines de combatientes (tamaño, ocultar/mostrar, luz, visión en oscuridad, alinear) y Pines libres.
- **Popover `🎲 Dados 3D`** (desde el pie de la Columna Izquierda): `d20 d12 d10 d8 d6 d4` + mute audio.
- **Ajustes secundarios del PJ** (`+Temp`, `Inspiración`, `Cansancio`, `Usos limitados` excedentes): en un acordeón compacto `▸ Más stats y usos` al final de la Columna Izquierda o dentro de `📋 Ficha completa`.

### Nivel 2 — OTRAS VISTAS / MODALES / VENTANAS DESACOPLABLES
- **Modal `📋 Ficha completa`:** 6 atributos (`FUE`–`CAR`), salvaciones, rasgos, conjuros completos y buscador de compendio.
- **Vista `#encounterView` (Etapa 3) y Ventanas Divididas (Etapa 5):** Registro completo de combate, compendio dedicado y bandeja de dados.
- **Ventana limpia TV (`player-map.html`):** Ya gestionada en Etapa 1 desde Popup y menú `☰`.

---

## 6. Wireframes Conceptuales (Notebook `1280×680`–`1366×690`)

### 6.1 Modo Combate en Vivo (Nivel 0 — 3 Columnas, `100dvh` sin scroll de página)
```text
┌─────────────────────────┬───────────────────────────────────────────────────┬──────────────────────────┐
│ [☰]  TURNO ACTUAL  [◂]  │ [📺 TV: En vivo] [⚙ Preparar mapa]     [9m ━━━]  │ TURNOS · R1   [＋][✎][⇄][▸]│
├─────────────────────────┤                                                   ├──────────────────────────┤
│ [Av] Khael      CA 17   │                                                   │ ┌──────────────────────┐ │
│      Guerrero · 9 m     │                                                   │ │▶18 Khael       CA 17 │ │
│ PG 38/44  ████████░     │                                                   │ │ ████████░ 38/44 PG   │ │
│ [-5][-1][+1][+5][+Est▾] │                                                   │ │ 🔥 Furia · ◎ Marca   │ │
│                         │               MAPA TÁCTICO 2D                     │ └──────────────────────┘ │
│ ●Acc  ▲Adic  ✦Reac  9m  │           (~780–850px × ~630px)                   │ ┌──────────────────────┐ │
│                         │                                                   │ │ 15 Lyra        CA 15 │ │
│ [⚔ Básicos|✧Conj|📋Est] │              (Tokens + Anillos                    │ │ █████████ 31/31 PG   │ │
│ ┌─────────────────────┐ │               de alcance SVG)                     │ │ ✓ Normal             │ │
│ │ ⚔ Espada larga  +7  │ │                                                   │ └──────────────────────┘ │
│ │   1d8+4 · 1,5 m     │ │                                                   │ ┌──────────────────────┐ │
│ ├─────────────────────┤ │                                                   │ │ 12 Goblin #1   CA 13 │ │
│ │ 🏹 Arco corto   +5  │ │                                                   │ │ ████░░░░░  4/10 PG   │ │
│ │   1d6+2 · 24/96 m   │ │                                                   │ │ 🌑 Oculto · Derrib.  │ │
│ ├─────────────────────┤ │                                                   │ └──────────────────────┘ │
│ │ ★ Tomar aliento     │ │  ┌─ #mapActionDock (solo al apuntar) ──────────┐  │ ┌──────────────────────┐ │
│ │   Adicional · 2/2   │ │  │ ⚔ Espada larga → Goblin #1 · [d20][Daño][✓] │  │ │  9 Orco jefe   CA 16 │ │
│ └─────────────────────┘ │  └─────────────────────────────────────────────┘  │ │ ███████░░ 28/40 PG   │ │
│ ▸ Más (Insp · Temp · +) │                                                   │ │ 👁 Visible           │ │
├─────────────────────────┤                              [- 100% +][◎][📏]    │ └──────────────────────┘ │
│ [📋 Ficha] [🎲] [↺Turno]│                                                   │ [  Siguiente turno →  ]  │
└─────────────────────────┴───────────────────────────────────────────────────┴──────────────────────────┘
```

### 6.2 Modo «⚙ Preparar mapa» (Drawer superpuesto sin empujar el mapa)
```text
┌─────────────────────────┬───────────────────────────────────────────────────┬──────────────────────────┐
│ [☰]  TURNO ACTUAL  [◂]  │ [📺 TV: Pausa 🔒] [⚙ Cerrar prep.]    [Esc: Pan] │ ⚙ PREPARAR MAPA      [×] │
├─────────────────────────┤                                                   ├──────────────────────────┤
│   (Columna izquierda    │                                                   │ [Escena|Niebla|Pared|Res]│
│    visible o plegable   │       EL MAPA NO SE MUEVE NI SE ENCOGE            ├──────────────────────────┤
│    mientras preparas)   │                                                   │ • Subir / URL / Editar   │
│                         │       [Píldora activa si dibujas pared/niebla]    │ • Rotar ±90° / Quitar    │
│                         │                                                   │ • Ancho (m) / Casilla    │
│                         │       Puedes arrastrar enemigos desde la          │ • Cuadrícula / Opacidad  │
│                         │       pestaña "Reserva" directo al tablero        │ • Imán / Descontar mov.  │
│                         │                                                   │                          │
│                         │                                                   │  (Al cambiar a pestaña   │
│                         │                                                   │   "Reserva": lista de    │
│                         │                                                   │   enemigos arrastrables  │
│                         │                                                   │   + pines libres)        │
└─────────────────────────┴───────────────────────────────────────────────────┴──────────────────────────┘
```

---

## 7. Hallazgos Positivos (Qué Conservar Intacto · `yas-audit` / `review-ui-design`)

1. **Dock táctico flotante no-bloqueante (`#mapActionDock`) + anillos SVG de alcance y movimiento:** permite resolver ataques, ventaja/desventaja, cobertura, maestrías de arma y tiradas 3D sin abrir modales que tapen el mapa. Se conserva intacto.
2. **Píldora dual `En vivo / Preparación DM` (`#mapSharePlayersToggle`):** evita spoilers en el TV de mesa mientras el DM prepara una nueva escena. Se conserva en Nivel 0 con texto más breve.
3. **Reserva de enemigos arrastrables (`attachReserveDrag`) y visión automática/umbra:** mecánica excelente para introducir emboscadas sin mostrarlas antes al TV; al alojarla en una pestaña del drawer superpuesto, el arrastre directo al mapa seguirá funcionando sin obstrucciones.
4. **Paleta dark-fantasy base (`--bg`, `--panel`, `--text`, `--green`, `--gold`):** contraste principal de `14.24:1` excelente para sesiones largas con poca luz en mesa.

---

## 8. Hipótesis y Aspectos No Verificados (`yas-audit`)

- **Hipótesis 1:** Con columnas laterales de `248px` (izquierda) y `252px` (derecha) en una notebook `1366×768` (o `1280×720` con escala 150% de Windows), el área central (`~780–850px × ~630px`) resultará suficientemente cómoda sin necesidad de plegar paneles en uso normal. *Cómo verificar:* probar en Chrome real a `1280×720` y `1366×768` tras implementar.
- **No verificado:** Contraste percibido real sobre el monitor/TV del usuario, comportamiento exacto de scrollbars nativos de Windows antes de añadir `color-scheme: dark`, y densidad visual con un combate real de 8+ combatientes.

---

## 9. Criterios de Aceptación para Implementación de Etapa 2

- [ ] **Layout 3 columnas `100dvh`:** Izquierda (turno activo + mov. básicos) · Centro (mapa al máximo, sin scroll de página) · Derecha (lista vertical de turnos con PG, CA, barra, iniciativa y estados).
- [ ] **Separación Combate vs. Preparación:** Las 40+ opciones de configuración + Reserva y Pines viven en el drawer superpuesto «Preparar mapa» (4 pestañas) sin empujar el tablero; Zoom/Centrar/Medir flotan sobre el mapa.
- [ ] **0 regresiones en IDs DOM y flujos:** Todos los IDs usados por `dm-map-controller.js`, `dm-map-bg-editor.js`, `dm-map-pointer-tools.js`, `dm-map-drag.js`, `dm-map-action-dock.js`, `dm-map-renderer.js` e `initiative-renderer.js` siguen funcionando (incluyendo arrastre desde Reserva, dibujo de paredes, niebla manual, targeting y sincronización TV/móvil).
- [ ] **Accesibilidad y contraste corregidos:** `.econ-pill.spent` ≥ 4.5:1, botones ≥ 24×24px, `tabular-nums`, `color-scheme: dark`, `aria-label` en botones de icono e inputs, `role="region"` en `#mapViewport`, confirmación al quitar fondo y soporte `prefers-reduced-motion`.
- [ ] **Clean Architecture:** Todo archivo nuevo o modificado ≤ 200 líneas y `python .agents/skills/clean-architecture/scripts/verify-standards.py` con salida `0`.

---

## 10. Decisiones Pendientes del Usuario (Antes de Modificar `src/`)

1. **`bg3-hotbar` inferior e `initiative-strip` superior en `#mapView`:**
   - ¿Aprobás **ocultar `.initiative-strip` en `#mapView`** (manteniéndola en `#encounterView`) **y reemplazar la `.bg3-hotbar` inferior** absorbiendo sus movimientos, economía y dados 3D en la Columna Izquierda y el botón `Siguiente turno` en la Columna Derecha? *(Alternativa: dejar la `bg3-hotbar` disponible pero oculta bajo un botón opcional).*
2. **Dónde se abre «⚙ Preparar mapa»:**
   - Al pulsar `⚙ Preparar mapa`, ¿preferís que el drawer **reemplace temporalmente la Columna Derecha** (alternando entre `Turnos` y `Preparar mapa` sin tapar el mapa ni perder la Columna Izquierda — ideal para arrastrar enemigos desde Reserva al tablero), o preferís un **panel flotante superpuesto sobre el borde del mapa**?
3. **Qué movimientos van visibles de entrada en la Columna Izquierda:**
   - ¿Te sirve que muestre por defecto **Armas equipadas + Acciones rápidas de clase/adicionales** (máx. ~4–6 botones inmediatos) y 2 pestañas compactas al lado para **Conjuros** y **Estándar** (Correr, Esquivar, Destrabar, Sin armas), dejando `📋 Ficha completa` (6 atributos + buscador) en el modal y `🎲 Dados 3D` en un popover compacto?

---

## 11. Decisiones Confirmadas del Usuario y Cierre de Etapa 2 (2026-11-28)

- **Decisión 1 (Ventana única `100dvh` sin scroll de página):** Se movió todo el contenido táctico de la barra inferior (`bg3-hotbar`) a la **Columna Izquierda** (`#mapLeftPanel`) y se ocultó `.initiative-strip` solo en `#mapView` (manteniéndola intacta en `#encounterView`), dejando el tablero central al 100% del alto útil sin deslizar la barra lateral del navegador. El Mapa de Jugadores (`player-map.html`) no se tocó (solo vistas, sin selección).
- **Decisión 2 (Desplegable superior «⚙ Preparar mapa»):** Se ubicó en una barra superior ultrafina con desplegable superpuesto (`#mapPrepDrawer`, 4 pestañas: `Escena y Cuadrícula`, `Luz y Niebla`, `Paredes`, `Reserva y Pines`) que **no empuja el mapa** y se desvanece automáticamente al arrastrar enemigos desde la Reserva al tablero.
- **Decisión 3 (Armas equipadas en mano + Conjuros al tildar):** En la pestaña `⚔ Armas` solo se muestran de entrada las armas equipadas en mano (ocultando las no equipadas en `<details>` desplegable) y los conjuros se muestran al pulsar la pestaña `✧ Conj.`.
- **Decisión 4 (PJ seleccionado fuera de turno):** Al hacer clic en cualquier PJ/combatiente que no esté en turno (en el mapa o en la Columna Derecha de turnos), el tablero muestra su **radio de visión y su recorrido en color lavanda/celeste más tenue** (`.vision-ring-inspected`, `.inspected-move-ring`, `.inspected-turn-aura`, `.inspected-token`), incluso de día, sin alterar el turno activo.
- **Verificación de cierre:**
  - `python .agents/skills/clean-architecture/scripts/verify-standards.py` → **PASSED** (`221` archivos, máx. `199` líneas, `0` errores).
  - Verificación de IDs DOM del Mapa Táctico → **`108` IDs verificados, `0` faltantes**.
  - Contraste WCAG de gemas gastadas (`.left-gems-grid .bg3-gem.spent`) recalculado con `scripts/contrast.py` → **`6.92:1` (PASS AA)**.
  - **Ajustes aprobados tras prueba visual en Chrome:**
    1. **Percepción Pasiva (`PP`)** agregada en cada tarjeta de la Columna Derecha debajo de los PG (`dm-map-turns-panel.js`, `map-turns-v3.css`).
    2. **Pestañas de acciones sin cortes (`...`):** cambiadas a 2 filas flexibles con nombres completos (`⚔ Armas`, `★ Clase`, `✧ Conjuros`, `📋 Estándar`, `👊 Sin armas`).
    3. **Ajuste de vida claro y personalizado:** etiqueta `Ajustar vida (PG):` sobre `-5 / -1 / +1 / +5` + botón `✎ Otro` que abre el cuadro de daño/curación/PG exactos (`openHpDialog`), y selector `+ Estado…` a ancho completo debajo.
  - Re-verificación final tras ajustes: `verify-standards.py` → **PASSED** (`221` archivos, máx. `199` líneas, `0` errores).
