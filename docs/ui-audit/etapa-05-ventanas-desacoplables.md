# Auditoría UI/UX — Etapa 5: Vistas Desacoplables («Dividir ventanas»: Compendio, Dados + Registro, Estudio de Escena y Reserva)

- **Etapa:** Etapa 5 de 8
- **Fecha:** 2026-11-28
- **Contexto físico confirmado:** DM con **notebook personal + TV de mesa (2 pantallas)**. Jugadores con **hojas físicas, celulares (PWA) y dados físicos**.
- **Uso real de estas superficies:** Permitir al DM sacar de la pantalla principal del Mapa Táctico (notebook) las herramientas de apoyo que necesita abiertas en paralelo —**Compendio**, **Dados + Registro**, **Estudio de Escena** y **Reserva**— en ventanas limpias e independientes que se sincronizan al instante con el tablero y el TV, sin duplicar pestañas ni perder espacio para el mapa.
- **Superficies y archivos auditados (solo lectura en esta fase — ningún archivo de `src/` modificado):**
  - Extensión y ventanas: `manifest.json`, `src/extension/background.js`, `src/extension/popup/popup.html`, `src/extension/popup/popup.js`, `src/extension/popup/popup.css`, `src/infrastructure/extension/chrome-bridge.js`
  - Sincronización y estado: `src/application/store/encounter-store.js`, `src/infrastructure/storage/vtt-channel.js`, `src/infrastructure/storage/state-storage.js`, `src/presentation/controllers/mobile-sync-controller.js`
  - Arranque, navegación y vistas origen: `index.html`, `src/presentation/main.js`, `src/presentation/controllers/navigation-controller.js`, `src/presentation/controllers/encounter-view-controller.js`, `src/presentation/templates/shell-template.js`, `src/presentation/templates/encounter-left-template.js`, `src/presentation/templates/encounter-right-template.js`, `src/presentation/templates/map-toolbar-template.js`, `src/presentation/templates/map-workspace-template.js`, `src/presentation/templates/map-prep-reserve-template.js`
  - Renderers e interacción de destino: `src/presentation/renderers/character-compendium-renderer.js`, `src/presentation/renderers/header-renderer.js`, `src/presentation/map/dm-map-prep-controller.js`, `src/presentation/map/dm-map-controller.js`, `src/presentation/map/dm-map-renderer.js`, `src/presentation/map/dm-map-reserve-renderer.js`, `src/presentation/map/dm-map-roster-renderer.js`, `src/presentation/map/dm-map-drag.js`
  - Estilos: `src/styles/layout/shell-drawer.css`, `src/styles/features/encounter-workspace-v3.css`, `src/styles/features/encounter-workbench-v3.css`, `src/styles/features/map-prep-drawer.css`, `src/styles/base/tokens-reset.css`
- **Objetivo único principal de esta etapa** *(regla `impeccable/distill`)*:
  > **Hacer que «Dividir ventanas» funcione de verdad: abrir Compendio, Dados + Registro, Estudio de Escena y Reserva como ventanas livianas e independientes, sincronizadas al instante con el Mapa DM y el TV, sin tapar el tablero ni pisar el estado de la mesa.**
- **Skills leídas y scripts ejecutados (con evidencia real):**
  1. `en/impeccable/reference/distill.md` y `clarify.md` (lectura completa)
  2. `en/ui-ux-pro-max/ui-ux-pro-max/scripts/search.py` (ejecutado ×4: `ux` multi-window/split-view/sync, `ux` floating utility/compact narrow layout, `ux` drag-and-drop fallback/keyboard WCAG 2.5.7, `style` dark mode compact utility panel)
  3. `en/jakubkrehel-design-skills/skills/better-layout/SKILL.md` (lectura completa)
  4. `en/vercel-web-design-guidelines/SKILL.md` + `references/command.md` (lectura completa + checklist `file:line`)
  5. `zh/review-ui-design-zh-en/review-ui-design/SKILL.md` + `references/interaction-quality.md` + **`scripts/contrast.py`** (ejecutado sobre 20 combinaciones reales de texto y borde en Popup, Shell y Preparar Mapa)
  6. `zh/7viow-ux-skills-zh/skills/7viow-ux-review/SKILL.md` + `references/severity-guide.md` (lectura completa)
  7. `es/design-system-skill-es/.claude/skills/yas-audit/SKILL.md` (lectura completa)
- **Tipo de evidencia y alcance:** Inspección directa de código fuente y cálculo matemático WCAG con `scripts/contrast.py` (**Comprobado**). El acomodo físico real de ventanas múltiples en Windows + Chrome sobre la notebook y el TV queda como **No verificado** hasta la prueba visual post-implementación.

---

## 1. Puntuación de Salud Actual (`yas-audit` · Pre-Rediseño Etapa 5)

| # | Categoría | Puntaje | Hallazgo clave comprobado |
| :--- | :--- | :---: | :--- |
| 1 | Apertura real y deduplicación de ventanas (`7viow`, `impeccable/distill`) | **0/4** | **Bug crítico en `background.js`:** `openOrFocusPopupWindow()` busca `index.html*` sin diferenciar parámetros, por lo que abrir una ventana flotante cuando el Mapa DM ya está abierto **no abre ninguna ventana nueva** — solo vuelve a enfocar la pestaña del Mapa. |
| 2 | Cobertura de herramientas desacoplables (`impeccable/distill`, `better-layout`) | **1/4** | Solo existe un botón para desacoplar la vista de Combate genérica (`?view=encounter&shell=compact`). No existen modos dedicados para **Compendio**, **Dados + Registro**, **Estudio de Escena** ni **Reserva**, y el **Panel Lateral** de Chrome carga el Mapa completo de 3 columnas aplastado. |
| 3 | Seguridad de sincronización multi-ventana (`7viow`, `interaction-quality`) | **1/4** | Aunque `BroadcastChannel` existe, abrir una segunda ventana de `index.html` ejecuta `saveState()` al arranque (riesgo de pisar el estado vivo o perder la imagen de fondo) y reinicia `rondaMobileStatus` a `idle`, haciendo que el Popup muestre **`Celulares: Offline`** aunque la sala esté activa. |
| 4 | Usabilidad inter-ventana y orientación (`impeccable/clarify`, `ui-ux-pro-max`) | **1/4** | Todas las ventanas comparten exactamente el mismo `<title>` (imposible distinguirlas en Alt+Tab); **Reserva** solo permite arrastrar dentro de la misma ventana (sin botón de 1 clic para ubicar en el mapa); **Estudio de Escena** no puede activar herramientas de pincel/pared en la ventana del Mapa principal. |
| 5 | Accesibilidad, contraste y semántica (`vercel`, `contrast.py`) | **2/4** | Todos los textos del Popup y menú pasan WCAG AA (`5.79:1–13.81:1`) y el foco visible da `11.30:1`, pero **6 bordes de controles/paneles fallan WCAG non-text `3.0:1`** (`1.36:1–1.89:1`), faltan `aria-label` en botones de Reserva/Pines y hay un `<div>` clickeable en marcadores. |
| **Total** | | **5/20** | **Banda: Crítico — La base de sincronización en vivo existe, pero la apertura de ventanas separadas hoy está rota por colisión de URL y carece de las 4 vistas dedicadas.** |

---

## 2. Inventario Actual de Aperturas de Ventana y Disparadores

| Disparador / Ruta | Ubicación actual | Qué hace hoy realmente | Problema comprobado | Destino propuesto |
| :--- | :--- | :--- | :--- | :--- |
| `🖥 Iniciar Mesa 2 Pantallas` | Popup (`popup.html:24`) y Menú `☰` (`shell-template.js:37`) | Abre `index.html?view=map` en pestaña + `player-map.html` en popup | Funciona bien si no hay flotantes; si hay una flotante abierta, `openOrFocusTab` puede enfocar la flotante en vez de la pestaña principal | Conservar como CTA principal, distinguiendo **ventana principal DM** vs **ventanas flotantes** |
| `🗺 Mapa DM` / `⚔ Combate` | Popup (`popup.html:29,35`) | Llaman a `openOrFocusTab('index.html?view=map')` o `index.html?view=encounter` | Si ya hay un `index.html` abierto en la otra vista, solo lo enfoca **sin cambiar de vista** (y puede enfocar una ventana flotante angosta) | Enfocar siempre la **pestaña principal del DM** y cambiar su vista si el DM eligió la otra |
| `◫ Panel Lateral` | Popup (`popup.html:38`) + `manifest.json:24` | Abre `chrome.sidePanel` cargando `index.html` sin parámetros | Carga el Mapa de 3 columnas comprimido en ~380 px de ancho (inusable) | Apuntar `side_panel.default_path` a un **modo compañero compacto** (con acceso a Dados+Log, Compendio, Turno y Reserva) |
| `⧉ Combate en ventana flotante` | Popup (`popup.html:46`), Menú `☰` (`shell-template.js:46`), Encuentro (`shell-template.js:103`) | Llama `RONDA_OPEN_DETACHED_VIEW` con `index.html?view=encounter&shell=compact` | **Roto si el Mapa está abierto:** `background.js:35` hace match por `index.html*` y enfoca el Mapa en vez de crear la ventana flotante | Deduplicar por **clave de ventana (`windowKey`)**, nunca por `index.html*` genérico |
| **Compendio** (desacoplable) | Solo dentro de Encuentro (`encounter-right-template.js:118`) | No se puede abrir aparte ni desde el Mapa Táctico | Obliga a salir del Mapa o abrir Ficha para consultar conjuros/rasgos/equipo de toda la party | **Nueva vista desacoplable** `?detached=compendium` con filtro por personaje, categorías y búsqueda instantánea |
| **Dados + Registro** (desacoplable) | Pestañas separadas dentro de Encuentro (`encounter-right-template.js:11,146`) | No se pueden ver juntos ni abrir aparte sobre el Mapa | Al anotar un dado físico no se ve el historial vivo al mismo tiempo | **Nueva vista desacoplable** `?detached=dice-log` que combina anotador de dados físicos + historial vivo (+ pestaña rápida `✦ Usos`) |
| **Estudio de Escena** (desacoplable) | Atrapado en desplegable `#mapPrepDrawer` (`map-toolbar-template.js:35-140`) | Tapa la mitad superior del tablero mientras se ajustan luz, niebla, cuadrícula o paredes | Si se abre aparte hoy no sincroniza selección de herramienta (`Paredes`/`Niebla`/`Alinear`) hacia el Mapa | **Nueva vista desacoplable** `?detached=scene` (`Escena`, `Luz/Niebla`, `Paredes`) con control remoto de herramientas hacia el Mapa DM |
| **Reserva** (desacoplable) | Pestaña 4 de `#mapPrepDrawer` (`map-prep-reserve-template.js`) | Solo permite arrastrar fichas hacia `#mapViewport` en la misma ventana | Imposible arrastrar entre ventanas; falta botón de 1 clic para ubicar en el mapa | **Nueva vista desacoplable** `?detached=reserve` (Reserva + Pines en mapa + Pines libres) con botón **«＋ Al mapa»** en 1 clic (también disponible en el Mapa) |
| `🗺 Pestaña DM` | Dentro de `⚙ Preparar mapa → Luz y Niebla` (`map-toolbar-template.js:126`) | Llama `openDmMapTab()` desde dentro del propio Mapa DM | **100% redundante** (enfoca la misma pestaña en la que ya estás) | **Reemplazar** por botón `⧉ Ventana aparte` para desacoplar el Estudio de Escena |

---

## 3. Hallazgos y Anotaciones Detalladas (Evidencia + Severidad)

> **Estado (`yas-audit`):** `Comprobado` · `Hipótesis` · `No verificado`  
> **Severidad (`7viow-ux-review`):** `Alta` · `Media` · `Baja`

### [E5-01] Bug crítico en `background.js`: la deduplicación por `index.html*` impide abrir cualquier ventana separada del DM
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:**
  - `src/extension/background.js#L25-L38`: tanto `openOrFocusTab(path)` como `openOrFocusPopupWindow(path)` hacen `focusExistingTab(targetUrl) || focusExistingTab(targetUrl.split('?')[0] + '*')`.
  - Como `index.html?view=map` e `index.html?view=encounter&shell=compact` comparten la base `chrome-extension://<id>/index.html`, la segunda comprobación (`index.html*`) **siempre encuentra la pestaña principal del Mapa DM** y la enfoca sin abrir la ventana flotante.
  - Además, `getWorkspaceStatus()` (`background.js#L40-L54`) tampoco distingue la pestaña principal del DM de las ventanas desacopladas, ni devuelve cuáles ventanas desacopladas están abiertas hoy.
- **Flujo afectado:** `DM en Mapa Táctico → abre Popup o menú ☰ → toca «Combate en ventana flotante» (o futuras vistas desacoplables) → nada se abre aparte`
- **Por qué molesta / carga cognitiva:** Rompe por completo la promesa de «Dividir ventanas» en el setup de 2 pantallas y confunde al DM, que hace clic varias veces sin entender por qué no aparece la ventana.
- **Reparación mínima recomendada:** Separar explícitamente el identificador de cada ventana (`main` para la pestaña principal sin `?detached=`, y una clave única `detached=<tipo>` para cada ventana flotante: `compendium`, `dice-log`, `scene`, `reserve`, `encounter`). Al pedir abrir una vista desacoplada, buscar **exactamente** su `detached=<tipo>` (si existe, enfocarla; si no, crear un popup limpio con tamaño ideal). Al pedir Mapa DM o Combate principal, buscar solo la pestaña principal (sin `detached=`) y, si ya existe en la otra vista, enviarle un mensaje ligero para cambiar de vista sin recargar. Exponer además la lista de ventanas abiertas en `RONDA_GET_WORKSPACE_STATUS` (para marcar con indicador verde «Abierta» en el Popup y en el menú).

### [E5-02] Riesgo de corrupción de estado y falsa desconexión de celulares al abrir una segunda ventana de `index.html`
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:**
  - `src/presentation/main.js#L100-L109`: toda ventana de `index.html` ejecuta:
    1. `initMobileSyncController()` (`#L100`) → llama `renderHostStatus({ status: 'idle', ... })` (`mobile-sync-controller.js#L120`) → escribe `rondaMobileStatus: { status: 'idle' }` en `chrome.storage.local` (`mobile-sync-controller.js#L61`), **pisando el estado real «En vivo» de la sala móvil** abierta en la ventana principal.
    2. `saveState()` (`#L109`) inmediatamente al cargar, **antes** de recibir el estado vivo de la ventana principal por `BroadcastChannel`. Si la imagen de fondo del mapa excedía `localStorage` (`state-storage.js#L43-L45`), esta llamada puede emitir un `STATE_UPDATE` con `bgImage: ''` o con un estado más viejo y pisar la ventana principal del Mapa/TV.
- **Flujo afectado:** `DM tiene Mapa + TV + Celulares conectados → abre ventana de Compendio o Dados → el Popup pasa a decir «Celulares: Offline» y el mapa puede perder cambios recientes`
- **Por qué molesta / carga cognitiva:** En plena partida genera pánico innecesario ("¿se desconectaron los celulares?", "¿se borró el fondo del mapa?").
- **Reparación mínima recomendada:** Detectar el modo desacoplado (`?detached=...`) en `main.js`:
  - **Nunca** inicializar el host PeerJS (`initMobileSyncController`) ni sobrescribir `rondaMobileStatus` en ventanas desacopladas.
  - **Nunca** llamar `saveState()` al arrancar una ventana desacoplada; en su lugar, disparar `postVttMessage({ type: 'REQUEST_STATE' })` para recibir el estado vivo más fresco de la ventana principal (con fallback seguro a `localStorage` + `restoreChromeMapBg`).

### [E5-03] Faltan las 4 vistas desacoplables dedicadas y el Panel Lateral de Chrome carga el Mapa completo aplastado
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:**
  - `src/extension/popup/popup.html#L43-L53`, `src/presentation/templates/shell-template.js#L36-L48`, `src/presentation/main.js#L103-L108`: no existe ningún modo para **Compendio**, **Dados + Registro**, **Estudio de Escena** ni **Reserva**.
  - `manifest.json#L23-L25`: `"side_panel": { "default_path": "index.html" }` abre el Mapa Táctico de 3 columnas en ~380 px de ancho en lugar de una vista compañera angosta.
  - `index.html#L7`: título estático único (`Ronda 2.0 — Mapa Táctico y Panel DM · D&D 2024`) para todas las ventanas, dificultando elegir ventana en Alt+Tab o en la barra de tareas de Windows.
  - `src/styles/layout/shell-drawer.css#L18-L36` + `navigation-controller.js#L95-L107`: en ventanas flotantes enfocadas, el botón `☰` y los atajos globales `1` / `2` / `M` pueden sacar al DM de su ventana auxiliar y cargar el Mapa Táctico por error dentro de una ventanita de 420 px.
- **Flujo afectado:** `DM quiere dejar el Mapa a pantalla completa en la notebook y tener Compendio, Dados + Registro, Estudio de Escena o Reserva en ventanas livianas o en el Panel Lateral`
- **Reparación mínima recomendada:**
  - Crear un **cascarón mínimo para ventanas desacoplables** (cabecera compacta de 1 línea con título de herramienta, indicador vivo `Ronda · Turno`, botón `🗺 Ir al Mapa` para enfocar la ventana principal y botón `×` o cambio rápido de herramienta, **sin `☰` ni atajos `1`/`2` que carguen el mapa ahí**).
  - Asignar un `document.title` claro por ventana: `Compendio · Ronda DM`, `Dados y Registro · Ronda DM`, `Estudio de Escena · Ronda DM`, `Reserva y Pines · Ronda DM`, `Combate · Ronda DM`.
  - Cambiar `side_panel.default_path` en `manifest.json` a un modo compacto dedicado (ej. `index.html?detached=companion` o `index.html?view=encounter&shell=compact`) pensado para ~380–440 px de ancho.

### [E5-04] Reserva y Estudio de Escena tienen dependencias directas del lienzo que fallan al separarlas de ventana
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:**
  - **Reserva (`dm-map-drag.js#L18-L90` + `dm-map-reserve-renderer.js#L24-L68`):** solo permite colocar enemigos arrastrando con `pointerdown` sobre `#mapViewport`. Entre dos ventanas separadas del navegador, `pointermove` sobre el lienzo de otra ventana no existe. Además incumple WCAG 2.5.7 (*Dragging Movements*, señalado por `ui-ux-pro-max`).
  - **Estudio de Escena (`map-toolbar-template.js#L35-L140` + `dm-map-controller.js#L98-L135`):** los controles de parámetros (imagen, cuadrícula, luz, niebla TV, memoria, deshacer, sincronizar cámara TV) ya modifican `state.map` y sincronizan vía `BroadcastChannel`; pero los 5 botones de herramienta sobre el tablero (`✎ Alinear imagen`, `🌑 Pintar niebla`, `☀ Revelar área`, `🧱 Dibujar pared`, `🧹 Borrar pared`) solo cambian `uiState.mapTool` en la ventana local y no avisan al Mapa principal.
  - Además, el botón `#openDmMapTabBtn` («🗺 Pestaña DM», `map-toolbar-template.js#L126`) es redundante dentro del propio Mapa DM.
- **Flujo afectado:** `DM abre Reserva o Estudio de Escena en ventana aparte → quiere bajar un enemigo al mapa o activar el pincel de niebla/paredes sobre el Mapa principal`
- **Reparación mínima recomendada:**
  - En **Reserva**: añadir un botón directo **«＋ Al mapa»** en cada enemigo (lo coloca en el centro actual de la cámara del Mapa DM con ajuste de cuadrícula y respetando el check «Revelar a jugadores al ubicar», notificando al instante a Mapa DM y TV). Mantener también el arrastre cuando se usa desde dentro del Mapa.
  - En **Estudio de Escena**: al activar una herramienta de dibujo (`Alinear imagen`, `Pintar niebla`, `Revelar`, `Dibujar pared`, `Borrar pared`), enviar un mensaje `MAP_TOOL_SELECT` por `BroadcastChannel` (con `tool` y `brushRadius`) y enfocar la ventana principal del Mapa DM para dibujar enseguida sin pasos extra.
  - Sustituir `#openDmMapTabBtn` por un botón limpio `⧉ Abrir en ventana` dentro de la cabecera de `⚙ Preparar mapa`.

### [E5-05] Oportunidades de destilación en **Compendio** y **Dados + Registro** como vistas independientes (`impeccable/distill` & `clarify`)
- **Estado:** Comprobado · **Severidad:** Media
- **Evidencia:**
  - `src/presentation/templates/encounter-right-template.js#L11-L79` y `#L146-L160`: en Encuentro, `🎲 Dados` y `📜 Registro` están en pestañas separadas; si el DM desacopla **Dados + Registro** a una ventana propia, ver el anotador arriba y el historial vivo justo debajo evita alternar pestañas en cada tirada.
  - `src/presentation/renderers/character-compendium-renderer.js#L82-L103`:
    - El selector de alcance solo ofrece `Personaje actual` o `Toda la party`; en una ventana dedicada de **Compendio** (que suele quedar abierta junto al mapa), elegir directamente un personaje concreto (ej. `Khael`, `Soren`, etc.) permite revisar un conjuro de un jugador sin alterar el turno ni entrar en modo inspección en el Mapa.
    - Corta silenciosamente en `.slice(0, 60)` sin indicar cuántos resultados se ocultaron si el filtro supera 60.
  - En la barra superior del Mapa Táctico (`map-toolbar-template.js#L6-L33`) o en `⚙ Preparar mapa`, hoy no hay un acceso rápido de 1 clic para desacoplar las herramientas del DM sin tener que ir al ícono de la extensión arriba a la derecha de Chrome.
- **Reparación mínima recomendada:**
  - Vista **Dados + Registro** (`?detached=dice-log`): layout vertical dividido (arriba: selector de dados físicos + total + daño/curar; abajo: historial en vivo con copiar/limpiar; con conmutador rápido para alternar la mitad inferior entre `📜 Registro` y `✦ Usos`).
  - Vista **Compendio** (`?detached=compendium`): barra fija de búsqueda (con `autocomplete="off"`), selector de personaje (`Turno actual`, `Toda la party` o cada PJ individual), chips de categoría (`Todo`, `Conjuros`, `Rasgos`, `Dotes`, `Armas`, `Habilidades`, `Equipo`) y aviso claro o botón «Ver todos» cuando hay más de 60 resultados.

### [E5-06] Contraste WCAG non-text, accesibilidad y checklist `vercel-web-design-guidelines` (`file:line`)
- **Estado:** Comprobado · **Severidad:** Media
- **Evidencia medida con `scripts/contrast.py` (20 combinaciones reales):**
  - **Fallos WCAG non-text (`< 3.0:1`) en bordes de botones/paneles:**
    - `src/extension/popup/popup.css:128` — `.secondary` border `#3b4534` sobre `#10130f`: **`1.86:1` (FAIL)**
    - `src/extension/popup/popup.css:159` — `.ghost-btn` border `#2e362a` sobre `#141813`: **`1.43:1` (FAIL)**
    - `src/extension/popup/popup.css:135` — `.split-drawer` border `#282f24` sobre `#10130f`: **`1.36:1` (FAIL)**
    - `src/styles/layout/shell-drawer.css:26` — `.sidebar-fab` border `#3c4635` sobre `#10130f`: **`1.89:1` (FAIL)**
    - `src/styles/layout/shell-drawer.css:100` — `.sidebar-close-btn` border `#353e30` sobre `#121611`: **`1.64:1` (FAIL)**
    - `src/styles/features/map-prep-drawer.css:91` — `.prep-subcard` border `#343d2e` sobre `#111510`: **`1.63:1` (FAIL)**
  - **Combinaciones verificadas OK (conservar):** botón primario Popup `#151e11/#bad28b` (`10.34:1`), secundarios `#e4ead9/#181e16` (`13.81:1`), píldoras vivas `#cbe39b/#1b2716` (`11.12:1`), turno `#d7e7b3/#1d2618` (`11.89:1`), foco `#bad28b/#10130f` (`11.30:1`), pestañas de preparación (`10.25:1–12.55:1`).
- **Hallazgos `vercel-web-design-guidelines` (`file:line`):**
  - `src/extension/popup/popup.css:4,58,109` — falta `color-scheme: dark`, `font-variant-numeric: tabular-nums` en `.turn-pill`, y `@media (prefers-reduced-motion: reduce)`.
  - `src/styles/layout/shell-drawer.css:14,66,67,112` — usar `100dvh` en lugar de `100vh`; añadir `overscroll-behavior: contain` en `.sidebar-scroll`.
  - `src/presentation/map/dm-map-reserve-renderer.js:54,59` — `cloneBtn` (`⧉`) y `delBtn` (`×`) sin `aria-label`.
  - `src/presentation/map/dm-map-roster-renderer.js:103,109,121,164` — botones solo-ícono (`⧉`, `↩`, `👁`/`◌`, `×`) sin `aria-label`; línea `:156` usa `<div class="map-roster-info">` clickeable en vez de `<button>`.
  - `src/presentation/templates/encounter-right-template.js:127` — `#dmCompendiumSearch` sin `autocomplete="off"`.

---

## 4. Propuesta de Destilación en 3 Niveles (`impeccable/distill`)

### Nivel 0 — SIEMPRE VISIBLE (Ventana principal limpia + Cabecera mínima en cada ventana flotante)
- **Ventana principal del DM (Notebook):** conserva el Mapa Táctico en 3 columnas al 100% de altura sin sumar barras fijas nuevas.
- **Cabecera mínima de cada ventana desacoplada (1 sola franja de ~38 px):**
  - Nombre de la herramienta (`📖 Compendio`, `🎲 Dados y Registro`, `🎬 Estudio de Escena`, `📦 Reserva y Pines`) + píldora viva `R1 · Nombre` (sincronizada al instante).
  - 1 botón compacto `🗺 Mapa` para volver/enfocar el tablero principal en 1 clic.
  - Sin botón `☰`, sin barra de campaña, sin pestañas de navegación innecesarias.

### Nivel 1 — DESPLEGABLE / MENÚ RÁPIDO «DIVIDIR VENTANAS» (Bajo demanda)
- **Popup de extensión (`popup.html`):** desplegable «Dividir ventanas» con los 4 accesos directos (+ Combate flotante y Guía Móvil), mostrando un punto verde **`● Abierta`** en las ventanas que ya están abiertas (al hacer clic la enfoca sin duplicarla).
- **Menú lateral `☰` del DM** y **botón `⧉` contextual** dentro de `⚙ Preparar mapa` (para sacar Estudio de Escena o Reserva) y en Encuentro (para sacar Compendio o Dados + Registro) — para que el DM pueda desacoplar desde donde ya está trabajando, sin ir al ícono de la extensión.

### Nivel 2 — LAS 4 VISTAS DESACOPLABLES DEDICADAS (Ventanas limpias `type: 'popup'` + Panel Lateral arreglado)
1. **📖 Compendio (`?detached=compendium`, ~460×780 px):**
   - Buscador instantáneo + filtro de personaje (`Turno actual`, `Toda la party`, o un PJ concreto) + chips de categoría (`Todo`, `Conjuros`, `Rasgos`, `Dotes`, `Armas`, `Habilidades`, `Equipo`).
   - Scroll vertical limpio de tarjetas con toda la info PHB 2024 sin tapar el tablero.
2. **🎲 Dados + Registro (`?detached=dice-log`, ~430×820 px):**
   - Mitad superior: selector de dados físicos + modificador + anotar resultado / aplicar daño al objetivo / curar.
   - Mitad inferior: **Registro de combate en vivo** (con Copiar / Limpiar) y pestaña rápida opcional a **✦ Usos limitados** del personaje actual.
3. **🎬 Estudio de Escena (`?detached=scene`, ~540×700 px):**
   - Las 3 pestañas de dirección del tablero: `🖼 Escena y Cuadrícula`, `🌑 Luz y Niebla`, `🧱 Paredes`, más control rápido `👁 TV: En vivo / 🔒 Pausa` y `◎ Sincronizar cámara TV`.
   - Tocar una herramienta de pincel/pared/alinear activa la herramienta en la ventana del Mapa principal y la enfoca automáticamente.
4. **📦 Reserva y Pines (`?detached=reserve`, ~440×780 px):**
   - Pestaña/sección principal **Reserva del DM** (añadir enemigos `＋`, clonar, toggle «Revelar al ubicar», y botón de 1 clic **«＋ Al mapa»** que los coloca en el centro visible de la cámara del Mapa DM).
   - Pestañas rápidas para **Pines y Visión** (luz/oscuridad/ocultar) y **Pines libres** (trampas, cofres, puertas).
5. **◫ Panel Lateral de Chrome (`side_panel`):** deja de cargar el Mapa aplastado y abre una **barra compañera angosta** donde el DM puede alternar en 1 clic entre `🎲 Dados+Log`, `📖 Compendio`, `📦 Reserva` y `⚔ Turno`.

### Qué se elimina o corrige por roto / redundante
- **Colisión `index.html*`** en `background.js`: se reemplaza por coincidencia exacta de ventana (`main` vs `detached=<clave>`).
- **Llamada destructiva `saveState()` al arrancar ventanas secundarias** e inicialización de `mobile-sync-controller` en ventanas desacopladas.
- **Botón redundante `🗺 Pestaña DM`** (`#openDmMapTabBtn`) dentro de `⚙ Preparar mapa → Luz y Niebla`.

---

## 5. Arquitectura de Sincronización Segura Entre Ventanas (Sin modificar `src/` todavía)

1. **Identificación por parámetro URL:**
   - Pestaña principal: `index.html?view=map` o `index.html?view=encounter` (sin `detached=`).
   - Ventanas desacopladas: `index.html?detached=compendium`, `index.html?detached=dice-log`, `index.html?detached=scene`, `index.html?detached=reserve`, `index.html?detached=encounter` (y `index.html?detached=companion` para el Panel Lateral de Chrome).
2. **Protocolo de mensajes en `BroadcastChannel` (`vtt-channel.js`):**
   - Al iniciar una ventana `detached`: envía `{ type: 'REQUEST_STATE' }` (NO ejecuta `saveState()` ni abre `RondaLiveHost`).
   - La ventana principal responde con `STATE_UPDATE` (ya implementado en `encounter-store.js#L141-L142`).
   - Nuevos mensajes ligeros:
     - `MAP_TOOL_SELECT`: `{ type: 'MAP_TOOL_SELECT', tool, brushRadius }` → Estudio de Escena activa pincel/pared/alinear en el Mapa principal.
     - `MAP_CENTER_POINT`: `{ type: 'MAP_CENTER_POINT', x, y }` → clicar un pin en la ventana Reserva centra la cámara del Mapa principal.
     - `DM_SWITCH_VIEW`: `{ type: 'DM_SWITCH_VIEW', view }` → desde el Popup, cambiar entre Mapa y Encuentro en la pestaña principal sin recargar.
3. **Colocar enemigo desde Reserva en 1 clic (`+ Al mapa`):**
   - Calcula el centro actual de la cámara del Mapa (`viewX/viewY/zoom` guardados en `state.map`, o el centro del tablero si no hay cámara guardada), ajusta a cuadrícula si `snap` está activo, marca `staged = false`, aplica `hidden = !reveal`, llama `saveState('all')` y sincroniza al instante con el Mapa DM y el TV.

---

## 6. Hallazgos Positivos (Qué Conservar Intacto · `yas-audit` / `review-ui-design`)

1. **`BroadcastChannel` bidireccional ya operativo (`encounter-store.js#L138-L149`):** cualquier cambio de PG, turno, tirada, registro, luz, niebla, paredes o reserva ya se propaga en tiempo real entre todas las ventanas del mismo origen de la extensión sin necesidad de backend.
2. **Cabecera viva del Popup (`popup.html#L9-L21`):** ver `Ronda · Turno`, `TV: Abierto/Cerrado` y `Celulares: código (N)` al abrir el ícono de la extensión tiene excelente contraste (`8.18:1–11.89:1`) y aporta contexto inmediato antes de tocar nada.
3. **Arquitectura limpia de templates y renderers:** Compendio, Dados, Usos, Registro, Escena y Reserva ya están separados en bloques y renderers propios, por lo que pueden mostrarse en modo desacoplado reutilizando los mismos IDs DOM y controladores sin duplicar lógica de negocio.

---

## 7. Hipótesis y Aspectos No Verificados (`yas-audit`)

- **Hipótesis 1:** Abrir **Estudio de Escena** o **Reserva** como ventana flotante (y agregar el botón «＋ Al mapa» de 1 clic) permitirá preparar emboscadas, luz y niebla sin tapar el Mapa Táctico de la notebook. *Cómo verificar:* prueba real en Chrome con Mapa DM + TV + Reserva/Estudio de Escena abiertos a la vez.
- **Hipótesis 2:** Arreglar `side_panel.default_path` para que cargue el modo compañero compacto hará que el **Panel Lateral de Chrome** sea la forma más cómoda de tener Compendio o Dados+Registro pegados al costado del Mapa en una notebook de 1 pantalla (mientras el TV proyecta el mapa de jugadores). *Cómo verificar:* probar `◫ Panel Lateral` junto al Mapa DM en Chrome real.
- **No verificado:** Posicionamiento automático de ventanas emergentes en Windows con 2 monitores (notebook + TV) y tamaño exacto cómodo de cada popup según la resolución real de la notebook del DM — pendiente de prueba visual en Chrome.

---

## 8. Criterios de Aceptación para Implementación de Etapa 5

- [x] Aprobación del usuario sobre las decisiones de diseño (Sección 9).
- [x] `background.js` + `window-manager.js` distinguen la pestaña principal del DM de cada ventana desacoplada (`compendium`, `dice-log`, `scene`, `reserve`, `encounter`) sin colisionar ni duplicar ventanas, e informan cuáles están abiertas.
- [x] Ventanas desacopladas sincronizan en vivo vía `REQUEST_STATE` sin pisar `rondaMobileStatus` ni el estado/fondo del Mapa principal, tienen `<title>` propio y cabecera limpia sin `☰`.
- [x] **Reserva** permite ubicar enemigos en el mapa en 1 clic (`＋ Al mapa`), y **Estudio de Escena** activa herramientas de dibujo/pared/niebla en el Mapa principal.
- [x] Panel Lateral de Chrome (`sidepanel.html`) carga una vista compañera angosta usable con 4 pestañas en lugar del Mapa aplastado.
- [x] Contraste WCAG non-text `≥ 3.0:1` verificado con `scripts/contrast.py` en bordes del Popup, Shell y vistas desacoplables (`13/13 PASS`, `3.23:1–4.53:1` non-text y `10.90:1–12.55:1` texto) + accesibilidad (`aria-label`, `<button>`, `100dvh`, `overscroll-behavior`, `prefers-reduced-motion`).
- [x] Clean Architecture intacta: ningún archivo > 200 líneas y `python .agents/skills/clean-architecture/scripts/verify-standards.py` con código `0`.

---

## 9. Decisiones Pendientes del Usuario (Antes de Modificar `src/`)

1. **Cómo preferís usar las 4 herramientas aparte en tu notebook (mientras el TV muestra el mapa de jugadores):**
   - ¿Ventanas flotantes independientes (podés moverlas libremente o cambiar con Alt+Tab) + arreglar el **Panel Lateral** de Chrome para tener una barra pegada al costado del mapa con pestañas (`Dados+Log`, `Compendio`, `Reserva`, `Turno`), o preferís enfocarte solo en ventanas flotantes independientes?
2. **Dónde querés los botones para «Desacoplar / Dividir ventanas»:**
   - ¿Tanto en el **menú de la extensión (Popup)** + **menú lateral** + **un botoncito discreto `⧉` dentro de cada herramienta** (en Preparar mapa, Reserva, Compendio y Dados) — mostrando cuáles ya están abiertas — o preferís mantenerlos centralizados solo en el Popup de la extensión y el menú lateral para no agregar ningún botón extra al Mapa?
3. **Cómo preferís bajar enemigos desde una ventana separada de Reserva (cuando no está pegada al tablero para arrastrar):**
   - ¿Botón directo **«＋ Al mapa»** que ubica al enemigo en el centro de lo que estás mirando en el Mapa (respetando si entra oculto o visible) y te deja moverlo después, o preferís que al tocar «＋ Al mapa» te lleve al Mapa para hacer clic exactamente en la casilla donde querés ponerlo?

---

## 10. Decisiones Confirmadas del Usuario y Cierre de Etapa 5 (2026-11-28)

- **Decisión 1 (Ventanas flotantes independientes + Barra Compañera en Panel Lateral):** Se implementaron las 4 ventanas desacoplables dedicadas (`?detached=compendium`, `?detached=dice-log`, `?detached=scene`, `?detached=reserve`, más `?detached=encounter`) con título propio y cabecera limpia de 1 línea (`Ronda · Turno` + `🗺 Mapa`), y se creó `sidepanel.html` (`?detached=companion`) para que el Panel Lateral de Chrome abra una barra compañera angosta con 4 pestañas (`🎲 Dados+Log`, `📖 Compendio`, `📦 Reserva`, `⚔ Turno`).
- **Decisión 2 (Accesos en Popup + Menú lateral + botón discreto `⧉` contextual con estado vivo):** Se actualizaron el Popup de la extensión (`popup.html/js/css`), el menú lateral `☰` (`#sidebarSplitGroup`) y los accesos discretos `⧉` en Preparar mapa (`#detachPrepViewBtn`), Reserva (`#detachReserveBtn`), Dados (`#detachDiceLogBtn`) y Compendio (`#detachCompendiumBtn`), con punto verde / etiqueta `● Abierta` cuando esa ventana ya existe (enfocándola sin duplicarla).
- **Decisión 3 (Botón directo «＋ Al mapa» en 1 clic desde Reserva):** Se agregó `placeReserveEnemyOnMap()` + botón `＋ Al mapa` en cada ficha de Reserva; coloca al enemigo en el centro visible de la cámara del Mapa DM (con ajuste a cuadrícula, desplazamiento automático si la casilla ya está ocupada y respeto al check «Revelar a jugadores al ubicar»). En **Estudio de Escena**, activar pinceles/paredes/alinear envía `MAP_TOOL_SELECT` y enfoca el Mapa principal; también conserva el interruptor `👁 TV: En vivo / 🔒 Pausa` arriba.
- **Sincronización segura y accesibilidad:** Se separó `src/extension/window-manager.js` para deduplicar exactamente por `main` vs `detached=<clave>`; las ventanas desacopladas piden estado con `REQUEST_STATE` sin ejecutar `saveState()` ni inicializar `mobile-sync-controller` (eliminando el falso `Celulares: Offline`). Se agregó selector individual por PJ y botón «Ver todos» en Compendio, `aria-label` y `<button>` semántico en Reserva/Pines, y contraste WCAG verificado (`13/13 PASS`).
- **Verificación de cierre:**
  - `python .agents/skills/clean-architecture/scripts/verify-standards.py` → **PASSED** (`237` archivos, máx. `199` líneas, `0` errores).
  - Contraste WCAG vía `scripts/contrast.py` → **13/13 PASS** (`3.23:1–4.53:1` non-text en bordes; `10.90:1–12.55:1` en textos/pestañas/botones).
  - Verificación de IDs DOM (Popup + controles de Etapa 5) → **0 IDs faltantes**.
  - Validación visual en Chrome real → pendiente de prueba del usuario al recargar la extensión.
