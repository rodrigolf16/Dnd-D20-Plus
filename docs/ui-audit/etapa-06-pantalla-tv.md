# Auditoría UI/UX — Etapa 6: Pantalla de Jugadores para TV de Mesa (`player-map.html`)

- **Etapa:** Etapa 6 de 8
- **Fecha:** 2026-11-28
- **Contexto físico confirmado:** DM con **notebook personal + TV de mesa (2 pantallas)**. Jugadores con **hojas físicas, celulares (`player.html`) y dados físicos en mesa**.
- **Restricción absoluta de esta pantalla:** **En el TV nunca se selecciona nada ni se hace clic.** Es una pantalla 100% pasiva/visual leída desde 1,5–3 metros de distancia alrededor de la mesa.
- **Superficies y archivos auditados (solo lectura en esta fase — ningún archivo de `src/` modificado):**
  - Vista HTML: `player-map.html`
  - Lógica y renderers: `src/presentation/player-map/main.js`, `camera-controller.js`, `fog-renderer.js`, `player-map-renderer.js`, `player-action-bar.js`, `player-range-overlay.js`, `turns-sidebar-renderer.js`
  - Integración compartida: `src/presentation/shared/map-render-utils.js`, `src/presentation/dice3d/dice-tray-overlay.js`, `src/application/use-cases/map-actions.js`, `src/domain/shared/formatters.js`
  - Estilos: `src/styles/features/player-map-bg3.css`, `feature-10.css`, `feature-12.css`, `feature-13.css`, `feature-14.css`, `feature-15.css`, `feature-16.css`, `feature-07.css`, `feature-08.css`, `bg3-hotbar.css`, `umbral-enemy-vision.css`, `dice-3d.css`, `src/styles/base/tokens-reset.css`
- **Objetivo único principal de esta etapa** *(regla `impeccable/distill`)*:
  > **Maximizar el tamaño real del mapa táctico con niebla de guerra en el TV y hacer inconfundibles a distancia el turno actual, quién sigue y las acciones en curso — eliminando controles de escritorio visibles, tarjetas diminutas que parecen clickeables y textos repetidos.**
- **Skills leídas y scripts ejecutados (con evidencia real):**
  1. `en/impeccable/reference/distill.md` y `clarify.md` (lectura completa)
  2. `en/ui-ux-pro-max/ui-ux-pro-max/scripts/search.py` (ejecutado ×4: `ux` TV/large screen readability, `ux` HUD overlay/fullscreen map, `style` dark mode OLED contrast/legibility, `ux` reduced motion/status banners)
  3. `en/jakubkrehel-design-skills/skills/better-layout/SKILL.md` (lectura completa)
  4. `en/vercel-web-design-guidelines/SKILL.md` + `references/command.md` (lectura completa + checklist `file:line`)
  5. `zh/review-ui-design-zh-en/review-ui-design/SKILL.md` + `references/visual-quality.md` + `references/interaction-quality.md` + **`scripts/contrast.py`** (ejecutado sobre 34 combinaciones reales de texto y bordes de `player-map.html`)
  6. `zh/7viow-ux-skills-zh/skills/7viow-ux-review/SKILL.md` + `references/severity-guide.md` (lectura completa)
  7. `es/design-system-skill-es/.claude/skills/yas-audit/SKILL.md` (lectura completa)
- **Tipo de evidencia y alcance:** Inspección directa de código fuente y cálculo matemático WCAG con `scripts/contrast.py` (**Comprobado**). La legibilidad real a 2–3 metros sobre el TV físico del DM (brillo, distancia y ángulo de visión) queda como **No verificado** hasta la prueba visual post-implementación.

---

## 1. Puntuación de Salud Actual (`yas-audit` · Pre-Rediseño Etapa 6)

| # | Categoría | Puntaje | Hallazgo clave comprobado |
| :--- | :--- | :---: | :--- |
| 1 | Adecuación a pantalla pasiva de TV (`impeccable/distill`, `7viow`) | **1/4** | La barra inferior (`#playerActionBar`, ~105 px) muestra tarjetas con apariencia de botones y scroll horizontal para armas/conjuros que ya están en hoja física y celular; además desaparece en turnos enemigos provocando saltos bruscos de tamaño en el mapa. |
| 2 | Aprovechamiento real del tablero (`better-layout`, `impeccable/distill`) | **1/4** | Fuera de pantalla completa, la barra superior fija (`54 px`) + la barra inferior (`~105 px`) consumen **~159 px de alto** (~15%–20% del TV) en controles y datos duplicados 2 y 3 veces. |
| 3 | Legibilidad a distancia (1,5–3 m) y jerarquía visual (`review-ui-design`, `ui-ux-pro-max`) | **1/4** | Numerosos textos clave están entre **`9px` y `11.5px`** (nombres en fichas `10px`, subtítulos de barra inferior `9–9.5px`, insignias `9.5–11px`), y se repite `✓ Sin estados` en todos los PJs sanos diluyendo los estados reales. |
| 4 | Comunicación clara y dirección desde la notebook (`impeccable/clarify`, `7viow`) | **2/4** | El banner de dados 3D proyectado al TV dice **`· clic para cerrar`**; la cortina de preparación nombra un control viejo del DM («Compartir con jugadores»); no hay anuncio temporal al cambiar de turno; el DM no puede alternar la columna de turnos del TV desde su notebook. |
| 5 | Contraste WCAG, bugs visuales y semántica (`contrast.py`, `vercel`) | **2/4** | **3 textos fallan WCAG AA** (`2.72:1–3.13:1` en estados gastados y `✓ Sin estados`) y **5 bordes fallan non-text `3.0:1`** (`1.31:1–2.49:1`); bug comprobado en `.pm-hp-track i.mid`/`.low` vs `hp-mid`/`hp-low` (la barra de vida inferior nunca cambia de color al bajar PG). |
| **Total** | | **7/20** | **Banda: Pobre — La niebla de guerra, la privacidad de enemigos y el seguimiento en vivo funcionan muy bien, pero la interfaz del TV está diseñada como si fuera un videojuego clickeable de escritorio en vez de un tablero pasivo visto a distancia.** |

---

## 2. Inventario Actual de Elementos Visibles en `player-map.html`

| Zona / Bloque | Elementos hoy visibles | ¿Es indispensable en un TV pasivo? | Problemas comprobados | Destino propuesto |
| :--- | :---: | :---: | :--- | :--- |
| Barra superior (`#playerMapHud`, `54 px`) | 10 (logo, campaña, turno, luz, ronda, `Turnos`, `−`, `100%`, `＋`, `Centrar`, `Pantalla completa`) | **No** (solo controles de ajuste ocasional del DM) | Visible siempre fuera de fullscreen; 6 botones de mouse/teclado que nadie en la mesa toca; duplica **Ronda**, **Luz** y **Turno actual** | **Auto-ocultar siempre** (aparece solo al acercar el mouse al borde superior o con teclas `F`/`T`/`0`), sin duplicar Ronda ni Luz |
| Barra inferior (`#playerActionBar`, `~105 px`) | Retrato, CA, PG, estados, banner vivo + hasta ~10 tarjetas de armas/clase/conjuros + 4 orbes de economía | **Parcial** (solo economía del turno y aviso de apuntado) | Letra diminuta (`9–11.5px`), aspecto de botones clickeables, scrollbar horizontal inusable en TV, duplica hoja física + celular, y **salta el mapa** al ocultarse en turnos de enemigos | **Eliminar tarjetas de armas/conjuros**; integrar economía del turno dentro de la tarjeta `AHORA` (o franja mínima sin tarjetas) + aviso flotante limpio cuando un jugador apunta desde el celular |
| Columna derecha (`#playerTurnsAside`, `292 px`) | Cabecera + lista vertical de turnos + pie de luz | **Sí** (orientación clave de la mesa) | Texto chico (`9.5–13.5px`), repite `✓ Sin estados` en todos los PJs, borde `1.31:1` (FAIL), no ofrece vista directa de economía del turno activo | **Potenciar para lectura TV**: tipografía más grande, ocultar `✓ Sin estados`, resaltar tarjeta `AHORA` con economía del turno, y permitir que el DM la muestre/oculte desde la notebook |
| Lienzo táctico (`#playerViewport`) | Mapa, cuadrícula, fichas, anillos de movimiento/alcance, niebla de guerra, escala | **Sí — Protagonista absoluto** | Nombres de fichas `10px`, etiqueta de movimiento `11px`, `cursor: grab` en toda la pantalla, sin anuncio visual al cambiar de turno | **Máximo espacio real (`100dvh`)**, etiquetas de fichas y distancias más legibles, halo de turno más claro y anuncio temporal de cambio de turno (2–3 s) |
| Cortina de preparación y estado vacío | `#playerPrepOverlay`, `#playerEmptyMsg` | **Sí** (privacidad mientras el DM prepara) | Copy con jerga interna («en su pestaña», «Compartir con jugadores», «en tiempo real») | **Simplificar copy** a tono claro y atmosférico de mesa sin mencionar botones internos del DM |
| Overlay Dados 3D (`dice-tray-overlay.js`) | Canvas 3D + banner de resultado | **Sí** (espectáculo en mesa) | El pie del banner dice `· clic para cerrar` en una pantalla donde nadie hace clic | **Ocultar el aviso de clic** cuando se proyecta en `player-map.html` y agrandar contraste/legibilidad para TV |

---

## 3. Hallazgos y Anotaciones Detalladas (Evidencia + Severidad)

> **Estado (`yas-audit`):** `Comprobado` · `Hipótesis` · `No verificado`  
> **Severidad (`7viow-ux-review`):** `Alta` · `Media` · `Baja`

### [E6-01] La barra inferior estilo videojuego (`#playerActionBar`) contradice el uso pasivo del TV, roba ~105 px y hace saltar el mapa en cada turno enemigo
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:**
  - `player-map.html#L83`, `src/presentation/player-map/player-action-bar.js#L43-L169`, `src/styles/features/player-map-bg3.css#L2-L88`.
  - Renderiza un dock inferior con tarjetas de armas (`EN MANO · ATAQUES`), habilidades (`CLASE / ADICIONAL`) y conjuros (`CONJUROS`) con bordes/sombras tipo botón y un contenedor `.pm-deck-groups` con `overflow-x: auto` (`player-map-bg3.css#L52`), imposible de desplazar en un TV sin mouse.
  - Sus tipografías oscilan entre `9px` (`.pm-deck-kicker`), `9.5px` (`.pm-st-chip`, `.pm-card small`), `10px` (`.pm-ac-shield`, `.pm-actor-name small`) y `11.5px` (`.pm-card-head`).
  - Cuando el turno pasa a un enemigo (`act.type === 'enemy'`, `player-action-bar.js#L46`), oculta el `<footer>` completo (`bar.hidden = true`), reduciendo/expandiendo de golpe el alto de `#playerViewport` y disparando saltos de encuadre entre turnos de PJs y enemigos.
  - **Bug visual comprobado:** `player-action-bar.js#L83` asigna `class="${hpClass(act.hp, act.maxHp)}"` (que devuelve `'hp-mid'` o `'hp-low'` según `src/domain/shared/formatters.js#L18`), pero `player-map-bg3.css#L36-L37` define `.pm-hp-track i.mid` y `.pm-hp-track i.low` → la barra de vida del dock inferior **siempre se pinta verde** aunque el personaje esté a 1 PG.
- **Flujo afectado:** `Jugadores miran el TV mientras resuelven su turno con hoja física + celular → la franja inferior roba espacio del mapa con tarjetas diminutas que parecen clickeables y saltan al cambiar de turno`
- **Por qué molesta / carga cognitiva:** El TV parece un panel de controles para hacer clic cuando nadie puede tocarlo; duplica lo que el jugador ya tiene en la mano (hoja + celular) y achica el tablero táctico.
- **Reparación mínima recomendada:** Quitar las tarjetas de armas, clase y conjuros del TV. Mantener estable el alto del lienzo (sin saltos al pasar a enemigos), mover los 4 indicadores de economía del turno (Acción, Adicional, Reacción, Movimiento) a la tarjeta `AHORA` en la columna de turnos (o a una franja compacta sin tarjetas si el usuario lo prefiere), y mostrar el apuntado en vivo desde celular (`📱 Arma → 🎯 Objetivo`) como un aviso flotante superpuesto de alta legibilidad sobre el mapa.

### [E6-02] La barra superior fija (`#playerMapHud`, 54 px) exhibe 6 botones de escritorio y triplica datos que ya están en pantalla
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:**
  - `player-map.html#L16-L34`, `src/styles/features/feature-10.css#L28-L77`, `src/styles/features/feature-12.css#L105-L132`.
  - `#playerMapHud` solo se oculta cuando el documento entra en API Fullscreen (`.player-map-body.is-fullscreen`). Al abrir el TV en ventana popup limpia (Etapa 1) o maximizada sin `F`, queda fija toda la sesión con `☰ Turnos`, `−`, `100%`, `＋`, `Centrar`, `⛶ Pantalla completa`.
  - **Triple duplicación comprobada:**
    - `RONDA N`: `#playerRoundBadge` (`player-map.html#L26`) + `#asideRoundBadge` (`#L74`).
    - Iluminación: `#playerLightBadge` (`#L25`) + `#asideLightFooter` (`#L78`).
    - Turno actual: `#playerTurnBanner` (`#L21`) + tarjeta `AHORA` en `#playerTurnsList` + retrato en `#playerActionBar`.
- **Flujo afectado:** `DM abre la ventana del TV → la arrastra al televisor → quedan botones de escritorio y rótulos repetidos ocupando la parte superior durante la partida`
- **Por qué molesta / carga cognitiva:** Ensucia el borde superior del TV con herramientas que pertenecen al DM, no a la mesa, y resta altura al mapa.
- **Reparación mínima recomendada:** Hacer que `#playerMapHud` sea **siempre auto-ocultable** (desliza desde el borde superior solo cuando el DM acerca el cursor arriba o enfoca con teclado) tanto en ventana normal como en pantalla completa, dejando el 100% de la altura libre para el mapa y eliminando los badges duplicados de Ronda y Luz cuando la columna de turnos está visible.

### [E6-03] Tipografía pensada para monitor a 50 cm, no para TV de mesa a 1,5–3 metros + ruido repetitivo `✓ Sin estados`
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:**
  - Escala actual demasiado pequeña para lectura de mesa:
    - Fichas en el mapa: `.map-token-label { font-size: 10px }` (`feature-08.css#L37`), `.map-marker-label { font-size: 10px }` (`#L102`), `.move-range-label { font-size: 11px }` (`bg3-hotbar.css#L35`).
    - Columna de turnos: `.player-turns-kicker` (`9.5px`, `feature-12.css#L156`), `.pturn-badge` (`9.5px`, `feature-13.css#L114`), `.pturn-hp-row span` (`11px`, `#L165`), `.pturn-ac-pill` (`10px`, `player-map-bg3.css#L91`), `.pturn-fx` (`11px`, `feature-14.css#L2`), `.pturn-top b` (`13.5px`, `feature-13.css#L106`).
  - `src/presentation/player-map/turns-sidebar-renderer.js#L168-L169`: cuando un personaje no tiene condiciones activas, imprime `✓ Sin estados` en cada fila. Con 4–6 PJs sanos, todas las tarjetas muestran una línea extra idéntica que camufla al único personaje que sí tiene *Furia*, *Concentración* o *Envenenado*.
  - `src/presentation/player-map/player-map-renderer.js#L128-L134`: las fichas en el tablero solo muestran badge para luz, furia o marca — no indican otras condiciones críticas (como *Concentración* o estados incapacitantes).
- **Flujo afectado:** `Jugador sentado al otro lado de la mesa intenta leer en el TV quién sigue, cuánta vida le queda a un aliado o qué estado tiene activo`
- **Por qué molesta / carga cognitiva:** Obliga a entrecerrar los ojos o preguntarle al DM datos que el TV ya está intentando mostrar.
- **Reparación mínima recomendada:** Subir la escala tipográfica del TV (nombres `15–17px`, PG/CA/insignias `12–13px`, etiquetas de fichas `12–13px`, números con `tabular-nums`), eliminar `✓ Sin estados` para que **solo aparezcan estados activos como pastillas de alto contraste**, y agrandar ligeramente las barras de vida (`8–9px`) y el halo del turno activo.

### [E6-04] Fricción de dirección desde la notebook del DM, falta de aviso al cambiar de turno y texto «clic para cerrar» en dados del TV
- **Estado:** Comprobado · **Severidad:** Media
- **Evidencia:**
  - `src/presentation/player-map/main.js#L32-L44`: el TV escucha `STATE_UPDATE`, `SYNC_CAMERA`, `FIT_CAMERA` y `DICE_3D_ROLL`, pero **no** recibe órdenes del DM para alternar la columna de turnos (`TV_TOGGLE_TURNS`) ni para encuadrar automáticamente el mapa o centrar en el personaje activo.
  - `src/application/use-cases/map-actions.js#L193-L196`: `syncPlayerCamera()` envía `panX/panY/zoom` en píxeles crudos del viewport chico de la notebook DM hacia el viewport grande del TV, desalineando el encuadre real entre pantallas de distinto tamaño.
  - Al avanzar de turno, solo cambia el borde de una tarjeta y un subtítulo chico arriba: no existe un **anuncio breve visual** (2–3 s) que avise a la mesa que ya empezó el turno de alguien nuevo.
  - `src/presentation/dice3d/dice-tray-overlay.js#L178`: el banner de dados 3D imprime `· clic para cerrar` también cuando se proyecta en el TV (donde nadie usa mouse).
  - `src/styles/features/feature-10.css#L85`: `.player-map-viewport { cursor: grab }` muestra una manito de arrastre en toda el área del TV si el puntero queda estacionado ahí.
- **Flujo afectado:** `DM avanza turno o tira dados en su notebook → jugadores no notan al instante el cambio de turno, ven "clic para cerrar" en el TV, y el DM tiene que cruzar el mouse al TV para ocultar/mostrar turnos`
- **Por qué molesta / carga cognitiva:** Rompe la fluidez de 2 pantallas (el DM debería dirigir todo desde su notebook) y deja pistas visuales de escritorio en una pantalla de TV.
- **Reparación mínima recomendada:**
  - Omitir `· clic para cerrar` cuando `dice-tray-overlay.js` corre en `player-map.html` (`body.player-map-body`).
  - Opcional (a validar con el usuario): añadir un **anuncio breve no bloqueante al cambiar de turno** (2,5–3 s, respetando `prefers-reduced-motion`) y controles remotos discretos en la barra/preparación del DM para alternar la lista de turnos o re-encuadrar el TV (`FIT_CAMERA` / centrar en el punto real del mapa en vez de `panX/panY` en píxeles crudos).

### [E6-05] Contraste WCAG fallido (3 textos y 5 bordes) + checklist `vercel-web-design-guidelines` (`file:line`)
- **Estado:** Comprobado · **Severidad:** Media
- **Evidencia medida con `scripts/contrast.py` (34 combinaciones reales):**
  - **Textos que FALLAN WCAG AA (`< 4.5:1`):**
    - `src/styles/features/player-map-bg3.css:93` — `.pturn-fx.clean` (`#7e8a74` con `opacity: 0.72` sobre `#171c15`): **`3.09:1` (FAIL)**
    - `src/styles/features/player-map-bg3.css:69` — `.pm-card.spent` (`opacity: 0.36`, efectivo `#62655d` sobre `#11140f`): **`3.13:1` (FAIL)**
    - `src/styles/features/player-map-bg3.css:87` — `.pm-orb.spent` (`opacity: 0.35`, efectivo `#525f41` sobre `#11140f`): **`2.72:1` (FAIL)**
  - **Bordes/separadores clave que FALLAN WCAG non-text (`< 3.0:1`):**
    - `src/styles/features/feature-13.css:27` — `.pturn-card` border `#262e22` sobre `#111510`: **`1.31:1` (FAIL)**
    - `src/styles/features/feature-12.css:140` — `.player-turns-aside` border-left `#283024` sobre `#070907`: **`1.46:1` (FAIL)**
    - `src/styles/features/feature-10.css:74` — `.light-pill` border `#384330` sobre `#121610`: **`1.75:1` (FAIL)**
    - `src/styles/base/tokens-reset.css:8` — `.outline-btn` border `#41493a` sobre `#121610`: **`1.95:1` (FAIL)**
    - `src/styles/features/player-map-bg3.css:4` — `.player-map-actionbar` border-top `#5b4f34` sobre `#070907`: **`2.49:1` (FAIL)**
  - **Combinaciones verificadas OK (conservar como base de alto contraste TV):** campaña `#edf0e4/#121610` (`15.84:1`), nombres en fichas `#e6ecda/#0f130e` (`15.52:1`), luz `#dce6c6/#1b2118` (`12.66:1`), CA `#bce4f5/#15222a` (`12.02:1`), PG `#cfd8be/#171c15` (`11.72:1`), orbes activos (`10.25:1–11.30:1`), `AHORA` (`10.08:1`), `SIGUIENTE` (`10.55:1`).
- **Hallazgos `vercel-web-design-guidelines` (`file:line`):**
  - `player-map.html:5` — agregar `viewport-fit=cover` para safe areas en modo full-bleed.
  - `player-map.html:20,62,72` — falta `<h1>` (salta a `<h2>`); agregar `aria-live="polite"` al anuncio de turno actual.
  - `player-map.html:28,30` — botones solo-ícono `#pZoomOut` (`−`) y `#pZoomIn` (`＋`) sin `aria-label`.
  - `src/styles/features/feature-10.css:21` — usar `height: 100dvh` en lugar de `100vh`.
  - `src/styles/features/feature-13.css:14` — añadir `overscroll-behavior: contain` en `.player-turns-list`.
  - `src/styles/features/feature-12.css:123`, `feature-13.css:29,153`, `player-map-bg3.css:35,61`, `dice-3d.css:24` — añadir soporte `@media (prefers-reduced-motion: reduce)`.
  - `src/styles/features/feature-13.css`, `feature-16.css`, `player-map-bg3.css` — añadir `font-variant-numeric: tabular-nums` en Ronda, PG, CA, Zoom y Escala.

### [E6-06] Textos con jerga interna de aplicación en cortina de preparación y estado vacío (`impeccable/clarify`)
- **Estado:** Comprobado · **Severidad:** Baja
- **Evidencia:**
  - `player-map.html#L21`: `Esperando sincronización del DM…` → lenguaje técnico de red.
  - `player-map.html#L56`: `Cuando el DM cargue un mapa o mueva figuras en su pestaña, se actualizará aquí en tiempo real…` → menciona «en su pestaña» y «en tiempo real».
  - `player-map.html#L63`: `En cuanto el DM active «Compartir con jugadores», el tablero y las figuras aparecerán automáticamente aquí.` → nombra un botón antiguo (en Etapa 2 pasó a llamarse `TV: En vivo`).
- **Reparación mínima recomendada:** Reescribir los tres mensajes en lenguaje limpio de mesa (ej. «Preparando la escena…», «El tablero aparecerá aquí en cuanto comience la escena.»), sin citar nombres internos de controles del DM.

---

## 4. Propuesta de Destilación en 3 Niveles (`impeccable/distill`)

### Nivel 0 — SIEMPRE VISIBLE EN EL TV (100% pasivo, legible a 1,5–3 m, máximo mapa)
1. **Tablero táctico a toda altura (`100dvh`):** sin barra superior fija y sin barra inferior de tarjetas de videojuego → **hasta +159 px extra de altura real** para el mapa y sin saltos de tamaño entre turnos de jugadores y enemigos.
2. **Fichas y ayudas visuales sobre el mapa (escala TV):**
   - Nombres de fichas y pines más legibles (`12–13px` con fondo oscuro de alto contraste).
   - Halo de turno activo más distinguible, anillo de movimiento restante y distancia en metros más clara.
   - Escala del mapa (`9 m · 6 casillas`) limpia y legible con `tabular-nums`.
3. **Columna derecha «Orden de combate» optimizada para distancia:**
   - Cabecera sobria con **Ronda** e **Iluminación** (un solo lugar en toda la pantalla).
   - Tarjetas grandes y limpias con retrato, nombre (`15–16px`), insignia `AHORA` / `SIGUIENTE`, barra de vida (`8px`), `PG` y `CA` (solo PJs; enemigos siguen ocultando vida y solo aparecen si están en visión real).
   - **Cero relleno:** se oculta `✓ Sin estados` en los personajes sanos para que los estados reales (*Furia*, *Concentración*, *Invisible*, condiciones) salten a la vista al instante.
   - **Tarjeta `AHORA` enriquecida (si el usuario aprueba quitar la barra inferior):** muestra de forma limpia y grande los 4 recursos del turno del PJ activo (`● Acción`, `▲ Adicional`, `✦ Reacción`, `⌁ X m`) con estados gastados en contraste AA real (≥ `4.5:1`), no atenuados a `0.35`.
4. **Avisos flotantes breves no bloqueantes (sin botones):**
   - **Anuncio de cambio de turno (2,5–3 s):** tarjeta flotante superior/central elegante con retrato y «Turno de [Nombre] · Ronda N» (desaparece sola; respeta `prefers-reduced-motion`).
   - **Aviso de apuntado en vivo:** cuando el jugador selecciona un ataque/conjuro desde su celular (`livePreview`), aparece una pastilla flotante grande y legible (`📱 Espada larga → 🎯 Goblin`) sin empujar el mapa.
   - **Dados 3D:** sin el texto «clic para cerrar».

### Nivel 1 — OCULTO HASTA ACERCAR EL MOUSE AL BORDE SUPERIOR (Controles de emergencia del DM)
- La barra superior (`#playerMapHud`) se auto-oculta **siempre** (no solo en pantalla completa), dejando una zona sensible en el borde superior.
- Al deslizar el cursor arriba (o pulsar `F`, `T`, `0`, `+`/`−`), aparecen únicamente los controles de ajuste del DM: `Turnos`, `− / % / ＋`, `Centrar` y `Pantalla completa` — con `aria-label`, bordes WCAG ≥ `3.0:1` y sin repetir Ronda ni Luz.

### Nivel 2 — DIRECCIÓN REMOTA DESDE LA NOTEBOOK DEL DM
- Además de `👁 TV: En vivo / 🔒 Pausa`, mejorar la sincronización de cámara (encuadrando el mismo **punto central del mapa** en vez de coordenadas crudas de píxeles) y ofrecer desde el DM un control rápido para **mostrar/ocultar la lista de turnos del TV** y **centrar el mapa completo en el TV**, evitando que el DM tenga que mover el puntero a la otra pantalla.

### Qué se elimina por redundante o contrario al TV pasivo
- **Tarjetas de armas, habilidades y conjuros en la barra inferior** (duplican hoja física + celular, parecen botones y tienen letras de `9–11.5px`).
- **Triple repetición del turno actual** y doble repetición de Ronda / Luz ambiental.
- **Etiqueta repetitiva `✓ Sin estados`** en todos los jugadores sanos.
- **Texto `· clic para cerrar`** en los dados 3D del TV y jerga de app en la cortina de preparación.

---

## 5. Hallazgos Positivos (Qué Conservar Intacto · `yas-audit` / `review-ui-design`)

1. **Privacidad impecable de enemigos (`player-map-renderer.js#L68-L115`, `turns-sidebar-renderer.js#L68-L75`):** nunca muestra barras de vida de enemigos, respeta `hidden`/`staged`, oculta enemigos fuera de visión real (`isPointVisibleToPlayers`) y reemplaza el nombre de un enemigo oculto por «Adversario». Conservar estrictamente intacto.
2. **Niebla de guerra + memoria + paredes + luz cálida (`fog-renderer.js`):** motor de visión y niebla limpio y rápido, con recorte por polígonos de paredes y luz cálida de antorchas. No tocar su lógica de dominio/renderizado.
3. **Cortina de preparación (`#playerPrepOverlay`):** bloquear la escena en 1 clic desde el DM mientras prepara emboscadas o cambia de mapa es una gran ventaja para mesa física — solo necesita pulir el texto y la atmósfera.
4. **Paleta dark-fantasy de alto contraste:** los colores base (`#edf0e4`, `#bad28b`, `#d3b878`, `#bce4f5` sobre fondos `#070907–#171c15`) alcanzan **`10:1–15.8:1`** (WCAG AAA), ideales para un TV en una sala con poca luz.

---

## 6. Hipótesis y Aspectos No Verificados (`yas-audit`)

- **Hipótesis 1:** Eliminar la barra inferior de tarjetas (integrando la economía del turno en la columna de turnos o en una franja mínima) y auto-ocultar la barra superior en todo momento hará que el mapa sea visiblemente más grande y eliminará el salto visual entre turnos de PJs y enemigos. *Cómo verificar:* prueba real en Chrome proyectado en el TV alternando turnos PJ ↔ enemigo.
- **Hipótesis 2:** Un anuncio breve de 2,5–3 s al cambiar de turno ayudará a los jugadores que miran su hoja física a notar al instante cuándo les toca sin depender de que el DM los llame en voz alta. *Cómo verificar:* prueba en partida o recorrido rápido de turnos desde la notebook.
- **No verificado:** Legibilidad exacta de los tamaños propuestos (`12–16px`) a la distancia y resolución real del TV físico de la mesa (1080p vs 4K con escalado de Windows) — pendiente de verificación visual en Chrome real tras implementar.

---

## 7. Criterios de Aceptación para Implementación de Etapa 6

- [x] Aprobación del usuario sobre las decisiones de diseño (Sección 8).
- [x] Cero elementos que parezcan clickeables en la vista pasiva del TV y cero texto «clic para cerrar» en dados 3D proyectados en el TV.
- [x] Mapa al máximo aprovechamiento vertical (`100dvh`) sin saltos de tamaño al alternar entre turno de jugador y turno de enemigo.
- [x] Contraste WCAG verificado con `scripts/contrast.py`: **20/20 PASS** (`8.32:1–17.28:1` en textos/estados gastados y `3.05:1–3.93:1` non-text en bordes).
- [x] Reglas `vercel-web-design-guidelines` cumplidas (`<h1>`, `aria-live="polite"`, `aria-label`, `viewport-fit=cover`, `100dvh`, `overscroll-behavior: contain`, `tabular-nums`, `prefers-reduced-motion`).
- [x] Privacidad de enemigos (sin PG, respeto a niebla/oculto/reserva) verificada sin regresiones.
- [x] Clean Architecture intacta: ningún archivo > 200 líneas y `python .agents/skills/clean-architecture/scripts/verify-standards.py` con código `0`.

---

## 8. Decisiones Pendientes del Usuario (Antes de Modificar `src/`)

1. **Franja inferior de armas y conjuros en el TV:**
   - *(Recomendado)* **Quitarla por completo** para dar el máximo espacio al mapa, integrando los 4 recursos del turno (Acción, Adicional, Reacción y metros restantes) en grande dentro de la tarjeta del turno actual a la derecha, y mostrando un aviso flotante limpio cuando alguien apunta desde su celular.
   - **Dejar solo una tira baja y limpia** con el personaje en turno, vida y sus 4 recursos (sin tarjetas chicas de armas ni conjuros).
   - **Conservar armas y conjuros abajo** pero agrandando la letra y quitándoles apariencia de botones.
2. **Barra superior con controles de ajuste (zoom, centrar, pantalla completa):**
   - *(Recomendado)* **Auto-ocultarla siempre** (incluso fuera de pantalla completa) y mostrarla solo si el DM acerca el mouse al borde superior del TV.
   - **Ocultarla solo en pantalla completa**, como funciona hoy.
3. **Ayudas visuales para el ritmo de mesa y control desde tu notebook:**
   - *(Recomendado)* **Anuncio breve al cambiar de turno (2–3 s) + control del TV desde la notebook** (mostrar/ocultar lista de turnos del TV y re-centrar cámara sin cruzar el mouse al TV).
   - **Solo anuncio breve al cambiar de turno**, dejando los controles de turnos únicamente en el TV.
   - **Sin anuncios temporales** (mapa siempre quieto; solo limpiar elementos repetidos, agrandar textos y corregir contraste).

---

## 9. Decisiones Confirmadas del Usuario y Cierre de Etapa 6 (2026-11-28)

- **Decisión 1 (Quitar barra inferior de armas/conjuros + economía en la tarjeta AHORA + aviso flotante):** Se eliminó `#playerActionBar` para liberar el 100% de la altura del TV y evitar saltos de mapa al alternar entre jugadores y enemigos. Los 4 recursos del turno (`● Acción`, `▲ Adicional`, `✦ Reacción`, `⌁ X/Y m`) se integraron en grande dentro de la tarjeta `AHORA` (`turn-card-builder.js` + `player-action-bar.js`) con estados gastados en contraste AAA (`8.32:1` + borde punteado `3.05:1`), y el apuntado en vivo desde celular/DM pasó a un aviso flotante pasivo (`#playerLiveCallout`).
- **Decisión 2 (Barra superior siempre auto-ocultable):** `#playerMapHud` ahora permanece oculta tanto en ventana normal como en pantalla completa y desliza suavemente solo si el DM acerca el puntero al borde superior (`#fsHoverZone`) o usa atajos (`F`, `T`, `0`, `+`/`−`), sin duplicar Ronda ni Luz. Cuando la columna de turnos se oculta, un chip discreto arriba a la izquierda (`#playerFloatingTurnChip`) mantiene la orientación de Ronda, turno actual y luz.
- **Decisión 3 (Anuncio breve al cambiar de turno + control remoto desde la notebook):** Se creó `turn-banner-controller.js` para anunciar cada cambio de turno durante 2,8 s (`#playerTurnToast`, indicando también quién sigue y ocultando identidad de enemigos no visibles). Desde la notebook del DM (`tv-remote-actions.js` + `map-toolbar-template.js` + `dm-map-controller.js`) se sumaron **`⛶ Encuadrar TV`** y **`☰ Turnos TV`**, y **`◎ Enfocar TV`** ahora centra la cámara del TV en el punto real del mapa que mira el DM.
- **Legibilidad a distancia, copy y limpieza:** Se escalaron tipografías de fichas, escala, dados 3D y columna de turnos para lectura a 1,5–3 m; se eliminó el repetitivo `✓ Sin estados` (solo se muestran estados activos como pastillas legibles); se quitó `· clic para cerrar` de los dados 3D cuando se proyectan en el TV; se limpió el copy de espera y preparación; y se corrigió el cursor de escritorio (`cursor: default` en el lienzo pasivo).
- **Verificación de cierre:**
  - `python .agents/skills/clean-architecture/scripts/verify-standards.py` → **PASSED** (`242` archivos, máx. `199` líneas, `0` errores).
  - Contraste WCAG vía `scripts/contrast.py` → **20/20 PASS** (`3.05:1–3.93:1` non-text en bordes; `8.32:1–17.28:1` AAA en textos, estados gastados y avisos).
  - Verificación de IDs DOM (TV + controles remotos DM) → **28 IDs TV + 3 IDs DM verificados, `0` faltantes**.
  - Validación visual en Chrome real sobre el TV de mesa → pendiente de prueba del usuario al recargar la extensión.
