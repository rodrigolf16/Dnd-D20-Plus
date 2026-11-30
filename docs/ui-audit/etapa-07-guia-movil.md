# Auditoría UI/UX — Etapa 7: Guía Móvil PWA de Jugadores (`player.html`)

- **Etapa:** Etapa 7 de 8
- **Fecha:** 2026-11-28
- **Contexto físico confirmado:** DM con **notebook personal + TV de mesa (2 pantallas)**. Jugadores con **hojas físicas de personaje, dados físicos en mesa y celular (`player.html` PWA)** mientras miran el tablero táctico y el orden de turnos en el TV.
- **Superficies y archivos auditados (solo lectura en esta fase — ningún archivo de `src/` modificado):**
  - Entrada y PWA: `player.html`, `player-manifest.webmanifest`, `player-sw.js`
  - Plantillas: `src/presentation/player-pwa/templates/mount-player-app.js`, `picker-template.js`, `shell-header-template.js`, `turn-tab-template.js`, `spells-tab-template.js`, `inventory-tab-template.js`, `checks-sheet-modals-template.js`
  - Lógica y renderers: `src/presentation/player-pwa/main.js`, `pwa-state.js`, `pwa-ui-helpers.js`, `picker-renderer.js`, `header-vitals-renderer.js`, `turn-wizard-controller.js`, `turn-chooser-renderer.js`, `turn-active-move-renderer.js`, `turn-move-builder.js`, `turn-bonus-builder.js`, `mobile-dice-sender.js`, `spells-tab-renderer.js`, `inventory-tab-renderer.js`, `inventory-store.js`, `checks-sheet-renderer.js`, `sync-controller.js`, `src/infrastructure/sync/live-client.js`
  - Estilos: `src/styles/player/main.css`, `tokens-base.css`, `picker.css`, `header-banner.css`, `turn-resources.css`, `turn-choices.css`, `turn-active-end.css`, `dice-cards.css`, `actions-spells.css`, `checks-sheet.css`, `modals-sync.css`, `inventory.css`, `v2-ux.css`, `extras.css`, `responsive.css`
- **Objetivo único principal de esta etapa** *(regla `impeccable/distill`)*:
  > **Hacer que, con una sola mano y sin scrollear de más, el jugador sepa al instante si es su turno, qué recursos le quedan, elija su acción para ver exactamente qué dados físicos agarrar en la mesa y cierre su turno con el pulgar — eliminando duplicaciones con la hoja física y el TV.**
- **Skills leídas y scripts ejecutados (con evidencia real):**
  1. `.agents/ui-ux-skills/en/impeccable/reference/distill.md` y `clarify.md` (lectura completa)
  2. `.agents/ui-ux-skills/en/ui-ux-pro-max/ui-ux-pro-max/scripts/search.py` (ejecutado ×4: `ux` touch target / thumb zone / bottom navigation, `ux` mobile stepper / progressive disclosure, `style` mobile dark mode OLED contrast, `ux` PWA safe area / offline / loading feedback)
  3. `.agents/ui-ux-skills/en/jakubkrehel-design-skills/skills/better-layout/SKILL.md` (lectura completa)
  4. `.agents/ui-ux-skills/en/vercel-web-design-guidelines/references/command.md` (lectura completa + auditoría `file:line`)
  5. `.agents/ui-ux-skills/zh/review-ui-design-zh-en/review-ui-design/SKILL.md` + `references/visual-quality.md` + `references/interaction-quality.md` + **`scripts/contrast.py`** (ejecutado sobre **38 combinaciones reales** de texto y bordes de `src/styles/player/`)
  6. `.agents/ui-ux-skills/zh/7viow-ux-skills-zh/skills/7viow-ux-review/SKILL.md` + `references/severity-guide.md` (lectura completa)
  7. `.agents/ui-ux-skills/es/design-system-skill-es/.claude/skills/yas-audit/SKILL.md` (lectura completa)
- **Tipo de evidencia y alcance:** Inspección directa de código fuente y cálculo matemático WCAG con `scripts/contrast.py` (**Comprobado**). La ergonomía real con una mano en distintos tamaños de celulares (iOS Safari PWA / Android Chrome) y la visibilidad con luz de sala quedan como **No verificado** hasta la prueba visual post-implementación.

---

## 1. Puntuación de Salud Actual (`yas-audit` · Pre-Rediseño Etapa 7)

| # | Categoría | Puntaje | Hallazgo clave comprobado |
| :--- | :--- | :---: | :--- |
| 1 | Foco en turno ágil y encaje con mesa física (`impeccable/distill`, `7viow`) | **1/4** | Se apilan **~390–470 px de cabecera y tarjetas repetidas** (más del 60% del celular) antes del primer botón de acción; además conviven 5 pestañas y botones de dados 3D compitiendo con los dados físicos y con datos ya presentes en hoja física y TV. |
| 2 | Ergonomía táctil y zona del pulgar (`ui-ux-pro-max`, `better-layout`) | **1/4** | Múltiples botones interactivos miden **`22–36 px`** (por debajo del estándar táctil móvil de `44–48 px`, e incluso `< 24 px` WCAG en dos casos); el botón «Fin de turno» queda escondido al fondo del scroll largo y eliminar un objeto borra al instante sin confirmación ni deshacer. |
| 3 | Claridad visual, estados y ausencia de contradicciones (`review-ui-design`, `better-layout`) | **2/4** | En modo en vivo, los 4 chips de recursos parecen botones activos pero al tocarlos solo rechazan el toque con un aviso; ocultar el botón `↻` deja un hueco muerto de `36 px` a la derecha del grid; fuera de turno se duplica el mismo mensaje en el banner superior y en la tarjeta de espera. |
| 4 | Lenguaje claro y consistencia de voz (`impeccable/clarify`) | **2/4** | Mezcla tuteo (*Elige, Toca, Escribe, Agarra*) con voseo (*Tocá, Tirá, ¡Sos el siguiente!, cantale*), expone jerga técnica (*PHB 2024*, *MODO HÍBRIDO*, *extensión de Chrome*, *v2.2*), usa un botón principal demasiado largo y envía `advantage`/`disadvantage` en inglés dentro del resumen al DM. |
| 5 | Contraste WCAG, accesibilidad y deuda técnica (`contrast.py`, `vercel`) | **1/4** | **5 textos fallan WCAG AA** (`1.51:1–4.44:1`), **8 bordes/controles fallan non-text `3.0:1`** (`1.21:1–2.11:1`), hay **0 reglas `:focus-visible`**, **0 soporte `prefers-reduced-motion`**, falta `color-scheme: dark`, falta `<h1>` en la vista del jugador y varios campos/iconos carecen de `aria-label`. |
| **Total** | | **7/20** | **Banda: Pobre — La lógica de D&D 2024, el asistente de dados físicos y la sincronización en vivo con el DM son muy sólidos, pero la interfaz móvil sufre sobrecarga vertical, demasiadas pestañas, controles chicos y deuda de contraste/accesibilidad.** |

---

## 2. Inventario Actual de Elementos Visibles en `player.html`

| Zona / Bloque | Elementos hoy visibles | ¿Es indispensable en el celular durante la partida? | Problemas comprobados | Destino propuesto |
| :--- | :---: | :---: | :--- | :--- |
| Barra superior fija (`.top-bar`, `~58 px`) | Avatar, nombre, clase/nivel, `⇄`, botón `Offline / En vivo` | **Sí** (identidad + conexión) | Sin `<h1>`, botón de conexión de solo `34 px` de alto, sin `:focus-visible` | **Conservar compacta** (`44 px` táctiles, `<h1>` semántico, estado de conexión claro) |
| Banner de turno (`#turnBanner`, `~70 px`) | Badge `RONDA N`, título de turno, subtítulo explicativo | **Sí** (orientación inmediata) | Fuera de turno repite exactamente lo mismo que `#waitingTurnCard` debajo; en tu turno gasta 3 líneas y suma espacio antes de tus acciones | **Unificar en 1 sola franja clara**: compacta cuando es tu turno y fusionada con la tarjeta de espera cuando actúa otro |
| Panel de vitales (`.vitals-panel`, `~145 px`) | `PG + barra`, `CA`, `VEL`, `INIC`, pastillas de estados, 4 chips de recursos + `↻` | **Parcial** (solo `PG`, estados activos y 4 recursos) | `CA`, `VEL` e `INIC` son fijos de la hoja física; `VEL` se duplica en el chip `10,5 m`; chips de `36 px` que en modo vivo engañan pareciendo clickeables; hueco muerto de `36 px` al ocultar `↻` | **Compactar a 2 filas limpias**: `PG + barra + estados activos` (y `CA` opcional) + los **4 recursos** con `44 px` y distinción visual clara entre modo en vivo (indicador) y offline (editable) |
| Callout guía (`#turnGuideBox`, `~130 px`) | Kicker `PHB 2024`, badge, resumen `"Te queda: …"` + tira de objetivos visibles | **Solo los objetivos visibles** | Repite palabra por palabra lo que ya muestran los 4 chips de recursos justo encima y roba ~75 px antes de los botones | **Eliminar la caja de texto repetida**; dejar solo la **tira compacta de enemigos visibles (objetivo)** cuando haya enemigos en rango |
| Lista de movimientos (`#turnChoicesPanel`) | `1 · Moverse`, `2 · Atacar`, `✧ Conjuros`, `3 · Adicional`, `📖 Estándar`, `🛡 Reacciones`, botón gastados | **Sí — Protagonista absoluto** | Queda empujada debajo del pliegue; botón `🔄 Cambiar arma (Adic.)` mide ~`22 px` y te saca de la pestaña; lista larga obliga a scrollear para llegar a `Fin de turno` | **Subir al primer pantallazo**; ofrecer **cambio rápido de arma en mano inline/popover** sin salir del turno |
| Panel de movimiento elegido (`#activeMovePanel`) | Volver, costo, título, Ventaja/Desv., Crítico, mods de clase, 2 cajas de dados físicos, **2 botones Dados 3D**, `Enviar al DM` | **Sí** (corazón del celular) | Los 2 botones `Tirar d20/daño en 3D` compiten con los dados físicos y con el botón principal `Enviar al DM`; texto del CTA demasiado largo | **Un solo CTA principal claro** (`Enviar acción al DM`); mover Dados 3D a un desplegable opcional («¿Sin dados físicos?») o quitarlos según decida el usuario |
| Barra `Fin de turno` (`#endTurnBar`) | Botón `✓ Fin de turno` + texto aclaratorio | **Sí** (cierre del turno) | Enterrada al final del scroll de todo el panel, fuera de la zona del pulgar | **Anclar de forma accesible en zona del pulgar** (cuando es tu turno) o compactarla sin tapar contenido |
| Barra inferior (`.bottom-nav`, `66 px`) | **5 pestañas:** `Turno`, `Conjuros`, `Equipo`, `Tiradas`, `Ficha` | **Parcial** (exceso de pestañas para mesa física) | 5 columnas apretadas en pantallas de `360–390 px`; `Equipo` duplica monedas/mochila de la hoja física; `Ficha` repite el orden de iniciativa del TV y equipo de la otra pestaña | **Destilar a 3 o 4 pestañas** (a confirmar con el usuario) |

---

## 3. Hallazgos y Anotaciones Detalladas (Evidencia + Severidad)

> **Estado (`yas-audit`):** `Comprobado` · `Hipótesis` · `No verificado`  
> **Severidad (`7viow-ux-review`):** `Alta` · `Media` · `Baja`

### [E7-01] Más de la mitad del celular (`~390–470 px`) se consume en cabeceras y datos repetidos antes del primer botón de acción
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:**
  - `src/presentation/player-pwa/templates/shell-header-template.js#L5-L64` y `turn-tab-template.js#L17-L24`.
  - En orden vertical se apilan: `.top-bar` (`~58 px`) + `#turnBanner` (`~70 px`) + `.vitals-row` (`PG`, `CA`, `VEL`, `INIC`, `~62 px`) + `.status-pills` (`0–32 px`) + `.resources-bar` (`~46 px`) + `#turnGuideBox` (`~115–155 px` con kicker `PHB 2024`, resumen redundante `"Te queda: Atacar · Adicional · X m"` y objetivos).
  - **Triple duplicación comprobada:**
    - La velocidad aparece en `#pStatSpeed` (`shell-header-template.js#L43`), en `#resMoveLabel` (`#L57`) y en `#turnGuideText` (`turn-chooser-renderer.js#L125`).
    - Los recursos restantes aparecen en los 4 chips de `.resources-bar` (`shell-header-template.js#L49-L61`) y se repiten como frase en `#turnGuideText` (`turn-chooser-renderer.js#L131-L133`).
    - Fuera de turno, `#turnBanner` (`header-vitals-renderer.js#L36-L43`) y `#waitingTurnCard` (`turn-chooser-renderer.js#L50-L53`) repiten exactamente quién actúa ahora y si tu Reacción está lista.
- **Flujo afectado:** `Llega tu turno → mirás el celular → tenés que scrollear para ver tus armas y acciones principales`
- **Por qué molesta / carga cognitiva:** En un celular de `667–780 px` (menos `66 px` de navegación inferior), el jugador ve casi solo encabezados y resúmenes redundantes antes de llegar a `Atacar` o `Moverse`.
- **Reparación mínima recomendada:** Eliminar `#turnGuideBox` como caja repetida (conservando únicamente la tira compacta de objetivos visibles), fusionar el aviso de espera fuera de turno en un solo bloque sin repetir `#turnBanner`, y compactar `.vitals-panel` dejando arriba lo vivo (`PG`, estados activos y recursos) mientras `CA`/`VEL`/`INIC` viven en Ficha / hoja física.

### [E7-02] Sobrecarga de 5 pestañas inferiores y competencia visual entre dados físicos vs botones de Dados 3D
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:**
  - `src/presentation/player-pwa/templates/checks-sheet-modals-template.js#L69-L90` + `src/styles/player/inventory.css#L2` (sobrescribe `responsive.css#L65` de 4 a 5 columnas).
  - `inventory-tab-template.js#L1-L44`: dedica una pestaña entera a monedas (`PO/PP/PC/PPT`), pociones, mochila y formulario de alta — tareas que en esta mesa se llevan en la hoja física, mientras que el único dato de combate real (**qué arma tengo en mano**) obliga a salir de `Turno` mediante `🔄 Cambiar arma (Adic.)` (`turn-tab-template.js#L83`).
  - `checks-sheet-renderer.js#L82-L98,133`: la pestaña `Ficha` vuelve a listar el orden de iniciativa (ya visible todo el tiempo en el TV y en la espera) y vuelve a listar `Equipo` (duplicado de la pestaña `Equipo`).
  - `src/presentation/player-pwa/mobile-dice-sender.js#L4-L45` + `turn-active-move-renderer.js#L102`: al elegir un ataque, justo entre las cajas de **DADO FÍSICO** y el botón principal `📤 Enviar al DM`, renderiza 2 botones grandes (`🎲 Tirar d20 en 3D` y `💥 Tirar daño en 3D`) que contradicen el uso de dados físicos en mesa y generan 4–5 botones compitiendo dentro de la misma tarjeta.
- **Flujo afectado:** `Jugador elige un ataque para ver qué dados físicos agarrar → se cruza con botones para tirar en 3D o salta entre 5 pestañas buscando cambiar de arma`
- **Por qué molesta / carga cognitiva:** Rompe la regla de «un objetivo principal por vista» (`impeccable/distill`, `better-layout`): la app intenta ser hoja completa + inventario + tirador 3D + rastreador de iniciativa, cuando la mesa ya tiene hoja física, dados físicos y TV.
- **Reparación mínima recomendada:** Reducir la navegación inferior a **3 pestañas claras** (o 4 si el usuario prefiere mantener Equipo visible), permitir **cambiar arma equipada directamente desde el bloque de ataque** (desplegable/hoja rápida) sin cambiar de pestaña, y replegar o quitar los botones de Dados 3D para que `Enviar al DM` sea el único botón primario.

### [E7-03] Áreas táctiles por debajo del mínimo móvil (`22–36 px`), bug de hueco vacío en recursos, botón «Fin de turno» fuera de alcance y borrado sin confirmación
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:**
  - **Controles sub-dimensionados** (regla `ui-ux-pro-max` 44–48 px móvil / `review-ui-design` WCAG 2.2 min `24×24 px`):
    - `.mini-swap-btn` (`inventory.css#L17-L24`): `padding: 4px 8px` → `~22 px` de alto (**FAIL WCAG 24 px**).
    - `.mini-seg-btn` (`modals-sync.css#L10-L18`): `padding: 4px 8px` → `~22 px` de alto (**FAIL WCAG 24 px**).
    - `.inv-del-btn` (`inventory.css#L66-L69`): `28×28 px`, pegado al stepper `−/+` (`32×32 px`, `checks-sheet.css#L38`) y **borra el objeto inmediatamente sin confirmación ni Deshacer** (`inventory-tab-renderer.js#L123`).
    - `.inv-coin-btns button` (`inventory.css#L58`): `min-height: 30 px`.
    - `.back-move-btn` (`turn-active-end.css#L24`): `padding: 6px 11px` → `~30 px`.
    - `.dialog-close` (`modals-sync.css#L135`): `32×32 px`.
    - `.sync-pill` (`tokens-base.css#L82`): `height: 34 px`.
    - `.seg-btn` (`dice-cards.css#L13`): `min-height: 34 px`.
    - `.res-chip` (`turn-resources.css#L30`): `height: 36 px`.
  - **Bug de layout comprobado en `.resources-bar` (`turn-resources.css#L25` + `header-vitals-renderer.js#L103`):** el CSS fija `grid-template-columns: repeat(4, 1fr) 36px;`, pero al conectarse en vivo oculta `#resetLocalTurnBtn` con `hidden`, dejando una columna vacía de `36 px` a la derecha que desalinea los 4 chips respecto al resto de la pantalla.
  - **Falsa interactividad en vivo (`main.js#L131-L137`):** conectados en vivo, los 4 chips de recursos siguen luciendo como botones activos (`cursor: pointer`, aspecto de pastilla tocable), pero al tocarlos bloquean la acción con un toast.
  - **Zona del pulgar invertida (`turn-tab-template.js#L126-L129`):** `#endTurnBar` queda al final de todo el scroll de la pestaña `Turno` (después de Acciones estándar y Reacciones), obligando a scrollear hacia abajo cada vez que termina el turno.
  - **Colisión sticky en `Tiradas` (`checks-sheet.css#L165`):** `.check-spotlight` hardcodea `top: calc(59px + env(safe-area-inset-top))` sin `scroll-padding-block-start` en el documento.
- **Flujo afectado:** `Uso con una mano en mesa → toques fallidos en chips chicos, borrado accidental al restar una poción, scroll extra para tocar "Fin de turno"`
- **Reparación mínima recomendada:** Subir áreas táctiles clave a `40–44 px` (y mínimo absoluto `36–40 px` con buena separación), arreglar `.resources-bar` para que use 4 columnas limpias cuando `↻` está oculto y estilizar los recursos en modo vivo como indicadores sobrios (no botones engañosos), exigir confirmación o Deshacer al borrar objetos, y mantener `Fin de turno` accesible en zona del pulgar cuando es tu turno.

### [E7-04] Contraste WCAG fallido (5 textos y 8 bordes/controles) + checklist `vercel-web-design-guidelines` (`file:line`)
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia medida con `scripts/contrast.py` (38 pares reales):**
  - **Textos que FALLAN WCAG AA (`< 4.5:1`):**
    - `src/styles/player/turn-resources.css:54` — `.res-chip.used` (`#6b7265` sobre `#171b16`): **`3.50:1` (FAIL)**
    - `src/styles/player/turn-resources.css:59` — `.res-chip.used .res-mark` (`opacity: 0.35`, eff `#343b31` sobre `#171b16`): **`1.51:1` (FAIL)**
    - `src/styles/player/turn-choices.css:33` — `.move-choice-card.spent` título (`opacity: 0.45`, eff `#787d71` sobre `#10130f`): **`4.43:1` (FAIL)**
    - `src/styles/player/turn-choices.css:33` — `.move-choice-card.spent` descripción (`opacity: 0.45`, eff `#545b4f` sobre `#10130f`): **`2.66:1` (FAIL)**
    - `src/styles/player/responsive.css:7` — `.init-row.defeated` (`opacity: 0.48`, eff `#787d73` sobre `#10130f`): **`4.44:1` (FAIL)**
  - **Bordes y controles que FALLAN WCAG non-text (`< 3.0:1`):**
    - `src/styles/player/tokens-base.css:6` — `--border` (`#2c3329` sobre `#10130f`): **`1.44:1` (FAIL)**
    - `src/styles/player/tokens-base.css:7` — `--border-strong` (`#434d3c` sobre `#10130f`): **`2.11:1` (FAIL)** y sobre `--panel` (`#171b16`): **`1.96:1` (FAIL)**
    - `src/styles/player/turn-choices.css:15` — `.move-choice-card` borde (eff `#3c4832` sobre `#10130f`): **`1.93:1` (FAIL)**
    - `src/styles/player/inventory.css:53` — `.inv-coin-card input` borde (`#2c3329` sobre `#171b16`): **`1.34:1` (FAIL)**
    - `src/styles/player/responsive.css:69` — `.bottom-nav` borde superior (`#434d3c` sobre `#10130f`): **`2.11:1` (FAIL)**
    - `src/styles/player/header-banner.css:136` — `.hp-track` fondo (`#252c22` sobre `#171b16`): **`1.21:1` (FAIL)**
    - `src/styles/player/turn-choices.css:137` — `.spent-toggle-btn` borde punteado (eff `#383b38` sobre `#10130f`): **`1.65:1` (FAIL)**
  - **Combinaciones verificadas OK (base sólida a conservar):** `--muted` sobre `--bg`/`--panel` (`5.89:1–6.87:1`), `btn-primary` (`10.32:1`), `end-turn-btn.ready` (`10.43:1`), `nav-tab.active` (`8.62:1`), `mob-target-chip.active` (`12.42:1`), `turn-banner.is-my-turn` badge (`10.32:1`).
- **Hallazgos `vercel-web-design-guidelines` (`file:line`):**
  - `src/styles/player/tokens-base.css:31` — falta `color-scheme: dark;` en `html` y falta `touch-action: manipulation;` en controles interactivos.
  - `src/styles/player/tokens-base.css` (todo `src/styles/player/`) — **cero reglas `:focus-visible`** en toda la PWA.
  - `src/styles/player/turn-resources.css:42` — `transition: all 0.15s ease;` → listar propiedades explícitas.
  - `src/styles/player/turn-active-end.css:65`, `picker.css:27`, `turn-choices.css:20`, `header-banner.css:144`, `extras.css:59` — **cero reglas `@media (prefers-reduced-motion: reduce)`** (el punto animado `pulseWait` parpadea indefinidamente).
  - `src/styles/player/modals-sync.css:100` — falta `overscroll-behavior: contain` en `#connectDialog`.
  - `src/styles/player/header-banner.css`, `dice-cards.css`, `inventory.css`, `checks-sheet.css` — falta `font-variant-numeric: tabular-nums` en valores numéricos.
  - `src/presentation/player-pwa/templates/shell-header-template.js:8,12,24,62` — falta `<h1>` dentro de `#playerShell`, falta `aria-label` en `#resetLocalTurnBtn` (`↻`), falta `aria-live="polite"` en `#turnBanner`, falta `width`/`height` en `<img>`.
  - `src/presentation/player-pwa/templates/inventory-tab-template.js:35,42` + `inventory-tab-renderer.js:67,92,122` — `#invNewName` sin `<label>`/`aria-label`, `style="width:100%"` inline, inputs de monedas sin `aria-label` ni `inputmode="numeric"`, botones `−`/`+`/`×` sin `aria-label`.
  - `src/presentation/player-pwa/templates/checks-sheet-modals-template.js:34,69,113` — `#skillSearch` sin `<label>`/`aria-label`, `#roomCodeInput` sin `spellcheck="false"`, `.bottom-nav` sin `aria-current="page"` / roles accesibles.

### [E7-05] Inconsistencia de voz (tuteo vs voseo), jerga técnica y CSS muerto (`impeccable/clarify` + `distill`)
- **Estado:** Comprobado · **Severidad:** Media
- **Evidencia:**
  - Mezcla de tuteo y voseo en la misma sesión:
    - Tuteo: `picker-template.js#L18` (*Elige*), `spells-tab-template.js#L7` (*Toca*), `checks-sheet-renderer.js#L18` (*Agarra… quédate*), `sync-controller.js#L101` (*Escribe*), `checks-sheet-modals-template.js#L93` (*Tú*).
    - Voseo: `header-vitals-renderer.js#L40` (*Tocá*), `turn-tab-template.js#L56` (*Tirá… cantale*), `turn-chooser-renderer.js#L49` (*¡Sos el siguiente!*), `turn-chooser-renderer.js#L129` (*Elegí*), `turn-bonus-builder.js#L79` (*ganás*).
  - Jerga interna o textos verbosos:
    - `player.html#L9`: `Ronda 2.2 — Guía Móvil de Jugador` (número de versión en el título).
    - `turn-tab-template.js#L19`: `TU TURNO PASO A PASO · PHB 2024`.
    - `turn-tab-template.js#L61`: `📤 Enviar al DM (el DM anota el resultado)` (se parte en 2–3 líneas en celulares angostos).
    - `checks-sheet-modals-template.js#L97,100,117`: `MODO HÍBRIDO`, `extensión de Chrome`, `fichas de Nivel20 en vivo`, botón críptico `↻ v2.2` sin indicar que actualiza la app.
    - `turn-active-move-renderer.js#L106`: envía `'advantage'` / `'disadvantage'` en inglés dentro de `modifiersLabel`.
  - **CSS muerto / solapado:** `dice-cards.css#L92-L124` (`.weapon-card`, `.weapon-card.highlight`, `.weapon-head`) ya no se usa en ningún HTML ni JS; `responsive.css#L65` fija 4 columnas en `.bottom-nav` mientras `inventory.css#L2` lo pisa a 5 columnas.
- **Reparación mínima recomendada:** Unificar toda la PWA en una sola voz clara y natural (español rioplatense/neutro consistente, sin jerga de reglas ni versiones en botones), traducir `modifiersLabel`, acortar el botón principal a `📤 Enviar acción al DM` y limpiar el CSS muerto.

---

## 4. Propuesta de Destilación en 3 Niveles (`impeccable/distill`)

### Nivel 0 — SIEMPRE VISIBLE EN EL CELULAR (Primer pantallazo, operable con el pulgar)
1. **Cabecera delgada (`~52 px`):** Avatar + nombre del personaje (`<h1>`) + botón de conexión claro (`En vivo` / `Offline`, `44 px` de alto).
2. **Estado vivo compacto (sin duplicados):**
   - **Cuando es tu turno:** franja verde compacta `⚔ ¡ES TU TURNO! · Ronda N` + fila de `PG` (con barra y temporales) + pastillas de estados activos (solo si existen) + **4 recursos del turno** (`Acción`, `Adicional`, `X m`, `Reacción`) en grid limpio de 4 columnas (sin hueco muerto a la derecha y con contraste WCAG AA cuando están gastados).
   - **Cuando actúa otro:** **una sola tarjeta de espera** (fusionando banner + espera) con quién actúa ahora, cuántos turnos faltan, tu **Reacción** lista abajo y un botón `Planear mi turno`.
3. **Objetivo en rango + Acciones del turno al alcance inmediato:**
   - Tira compacta de enemigos visibles en el mapa (solo cuando hay enemigos en rango).
   - Tus acciones disponibles visibles **arriba del pliegue**: `⚔ Atacar` (con acceso directo para cambiar arma equipada sin cambiar de pestaña), `⌁ Moverse`, `✧ Conjuros` (si tiene), `⚡ Adicional` y `🛡 Reacciones`.
4. **Cierre de turno en zona del pulgar:** cuando es tu turno, botón `✓ Fin de turno` siempre fácil de alcanzar (anclado sobre la barra inferior o sticky limpio, sin tener que scrollear hasta el fondo).
5. **Pantalla de movimiento elegido centrada en dados físicos:**
   - Modificadores táctiles claros (`Normal / Ventaja / Desventaja`, `Crítico ×2`, rasgos de clase) + **cajas grandes de qué dados físicos agarrar en la mesa** (`1. Impactar`, `2. Si impacta`).
   - **Un solo botón principal claro:** `📤 Enviar acción al DM` (o `✓ Marcar usado` en offline).

### Nivel 1 — BAJO DEMANDA / DESPLEGABLE (Sin ruido hasta que lo pedís)
- **Acciones estándar 2024** (`Correr`, `Esquivar`, `Destrabarse`, `Esconderse`, `Sin armas`) en acordeón plegado (como hoy, con mejor área táctil y contraste).
- **Cambiar arma equipada (En mano):** desplegable/popover directo dentro del bloque de ataque para cambiar arma sin abandonar el turno.
- **Opciones de dados 3D (si el usuario elige conservarlas):** plegadas en un desplegable secundario («¿Sin dados físicos? Tirar en 3D») debajo del botón principal.
- **Movimientos ya gastados:** botón discreto con contraste AA para mostrarlos solo si hace falta.
- **Modal de conexión a la sala del DM:** texto limpio sin jerga técnica y botón claro `Actualizar app` en lugar de `↻ v2.2`.

### Nivel 2 — PESTAÑAS SECUNDARIAS SIMPLIFICADAS (3 o 4 pestañas, no 5 apretadas)
- **`⚔ Turno`:** el flujo principal de combate y dados físicos (90% del tiempo en partida).
- **`✧ Conjuros / Usos`:** espacios de conjuro, usos limitados (Furia, Emboscador, Inspiración) y filtros rápidos de conjuros con acceso directo a lanzar.
- **`🎲 Tiradas y Ficha` (o `🎲 Tiradas` + `📜 Ficha y Equipo`):** calculadora rápida de dados físicos para atributos, salvaciones y habilidades + secciones plegables de Maestrías, Rasgos/Dotes y (opcionalmente plegado) Monedas/Mochila/Pociones.

### Qué se elimina por redundante o contrario al uso en mesa física
- **Caja de texto repetida** (`TU TURNO PASO A PASO · PHB 2024` + `"Te queda: …"`) que duplica los 4 chips de recursos.
- **Doble aviso fuera de turno** (banner superior + tarjeta de espera diciendo lo mismo).
- **Velocidad duplicada** y **CA/Iniciativa fijos** en la cabecera de combate (permanecen disponibles en Ficha y en la hoja física).
- **Orden de iniciativa repetido** en Ficha si ya está en el TV (o plegado para modo offline).
- **CSS muerto** de tarjetas v1 (`.weapon-card*`) y el hueco vacío de `36 px` en la barra de recursos en vivo.

---

## 5. Hallazgos Positivos (Qué Conservar Intacto · `yas-audit` / `review-ui-design`)

1. **Asistente de dados físicos paso a paso (`turn-active-move-renderer.js`, `analyzeDiceExpressions`):** desglosar exactamente cuántos dados de cada cara agarrar (`1 × d20`, `2 × d6`, `sumar +5`) y sumar automáticamente *Marca del cazador*, *Furia*, *Ataque furtivo* y *Crítico ×2* es el mayor valor diferencial de la app para mesa física.
2. **Evaluación automática de condiciones y distancia (`evaluateMobileAttackConditions`, `weaponRangeHint`):** detectar rango corto/largo, pared bloqueando, enemigo derribado o *Molestar* y preseleccionar Ventaja/Desventaja ahorra muchísimo tiempo en mesa.
3. **Arquitectura híbrida offline-first (`player-sw.js`, `live-client.js`, `player-pwa-storage.js`):** funciona sin internet con caché fresco, reconecta sola al volver a abrir el celular (`visibilitychange` / `online`) y vibra brevemente cuando empieza tu turno.
4. **Paleta dark-fantasy OLED-friendly coherente con el TV:** los tonos principales (`#eceee4`, `#bad28b`, `#d9be7b`, `#fbd7d0` sobre `#10130f–#171b16`) logran **`7.0:1–12.4:1`** (WCAG AAA) y ahorran batería en celulares con pantalla OLED.

---

## 6. Hipótesis y Aspectos No Verificados (`yas-audit`)

- **Hipótesis 1:** Quitar la caja de texto repetida y compactar la cabecera de vitales hará que las armas y acciones del turno entren en el primer pantallazo sin scrollear en celulares de `667–844 px`. *Cómo verificar:* prueba real en DevTools móvil (`360×740`, `390×844`) y celular físico.
- **Hipótesis 2:** Anclar el botón `✓ Fin de turno` en la zona del pulgar (cuando es tu turno) reducirá el tiempo muerto entre turnos en mesa. *Cómo verificar:* recorrido completo de un turno (elegir arma → enviar al DM → cerrar turno) en celular real.
- **No verificado:** Comportamiento real de `env(safe-area-inset-bottom)` y teclado virtual en iOS Safari instalado en pantalla de inicio (PWA standalone) y vibración `navigator.vibrate` en Android — pendiente de prueba tras implementar.

---

## 7. Criterios de Aceptación para Implementación de Etapa 7

- [x] Aprobación del usuario sobre las decisiones de diseño (Sección 8).
- [x] Reducción medible de altura de cabecera antes del primer botón de acción (eliminación de caja de texto duplicada, stats estáticos movidos a Ficha y fusión del aviso fuera de turno).
- [x] Áreas táctiles principales ≥ `40–48 px` (ningún control interactivo < `34–36 px`), sin hueco vacío en recursos en modo vivo, y botón **Deshacer** de 6 s al quitar objetos del inventario.
- [x] Contraste WCAG verificado con `scripts/contrast.py`: **19/19 PASS** (`6.91:1–11.51:1` AA/AAA en textos y estados gastados/caídos; `3.32:1–5.21:1` non-text en bordes y controles).
- [x] Reglas `vercel-web-design-guidelines` cumplidas (`color-scheme: dark`, `:focus-visible`, `prefers-reduced-motion`, `touch-action: manipulation`, `tabular-nums`, `<h1>`, `aria-label`, `aria-live`, `overscroll-behavior: contain`, `inputmode="numeric"`, `spellcheck="false"`, sin `transition: all`).
- [x] Voz rioplatense unificada, cero jerga interna y cero CSS muerto.
- [x] Clean Architecture intacta: ningún archivo > 200 líneas y `python .agents/skills/clean-architecture/scripts/verify-standards.py` con código `0`.

---

## 8. Decisiones Pendientes del Usuario (Antes de Modificar `src/`)

1. **Cantidad de pestañas en la barra inferior del celular:**
   - *(Recomendado)* **3 pestañas (`Turno`, `Conjuros / Usos`, `Tiradas y Ficha`) + cambio rápido de arma sin salir del turno** — monedas y mochila quedan plegadas dentro de Ficha para no repetir la hoja física.
   - **4 pestañas (`Turno`, `Conjuros / Usos`, `Tiradas`, `Equipo y Ficha`)** — conserva el acceso directo a Equipo/Mochila unido con Ficha.
   - **Mantener las 5 pestañas actuales** — solo mejorando tamaños táctiles, contraste y duplicados internos.
2. **Cabecera superior y ubicación del botón «Fin de turno»:**
   - *(Recomendado)* **Cabecera compacta (solo personaje, conexión, PG, estados y tus 4 recursos) + botón «Fin de turno» fijo abajo al alcance del pulgar cuando es tu turno** — sacando CA, Velocidad e Iniciativa repetidos arriba y el texto duplicado para ver tus ataques apenas abrís el celular.
   - **Cabecera compacta sin duplicados, pero «Fin de turno» al final de la lista** (sin barra fija extra encima de las pestañas).
   - **Conservar PG, CA, Velocidad e Iniciativa visibles arriba**, eliminando solo el bloque de texto repetido debajo.
3. **Botones de «Tirar d20 / daño en 3D» en la pantalla de ataque del celular:**
   - *(Recomendado)* **Replegarlos en un botón secundario discreto («¿Sin dados físicos? Tirar en 3D»)** — deja la pantalla enfocada en los dados físicos y en un solo botón principal claro para avisar al DM.
   - **Quitarlos del celular** — la guía móvil queda 100% orientada a dados físicos en mesa.
   - **Dejarlos visibles tal como están**, solo bajándolos de peso visual debajo del botón de enviar al DM.

---

## 9. Decisiones Confirmadas del Usuario y Cierre de Etapa 7 (2026-11-28)

- **Decisión 1 (3 pestañas abajo + cambio rápido de arma inline):** La navegación inferior pasó a **3 pestañas amplias** (`⚔ Turno`, `✧ Conjuros / Usos`, `🎲 Tiradas y Ficha`). En `Turno`, el botón `🔄 Cambiar arma` abre un desplegable directo para equipar/guardar armas en mano sin abandonar el turno. Dentro de `Tiradas y Ficha`, un selector limpio separa `🎲 Tiradas rápidas` de `📜 Ficha y Equipo` (con franja de estadísticas fijas `CA / VEL / INIC / PP` y acordeones para Equipo/Monedas/Pociones, Maestrías, Rasgos, Orden de combate y Perfil). Además, quitar un objeto ahora ofrece un botón **Deshacer** durante 6 segundos.
- **Decisión 2 (Cabecera compacta + «Fin de turno» en zona del pulgar):** Se eliminó la caja de texto repetida y se movieron `CA`, `VEL` e `INIC` a Ficha para priorizar los ataques arriba del pliegue. Fuera de turno, `#turnBanner` se oculta para no repetir `#waitingTurnCard`. Se corrigió el hueco muerto de `36 px` en `.resources-bar` en vivo, diferenciando visualmente indicadores en vivo vs botones offline, y `#endTurnBar` queda anclada en zona del pulgar justo encima de las pestañas únicamente cuando es tu turno.
- **Decisión 3 (Dados físicos como foco + Dados 3D plegados):** En la tarjeta de ataque, `📤 Enviar acción al DM` quedó como único botón principal y los botones `Tirar d20 / daño en 3D` pasaron a un desplegable discreto (`🎲 ¿Sin dados a mano? Tirar en 3D`) debajo.
- **Verificación de cierre:**
  - `python .agents/skills/clean-architecture/scripts/verify-standards.py` → **PASSED** (`245` archivos, máx. `199` líneas, `0` errores).
  - Verificación de IDs DOM del cliente móvil → **138 IDs definidos / 121 referenciados, `0` faltantes**.
  - Contraste WCAG vía `scripts/contrast.py` → **19/19 PASS** (`3.32:1–5.21:1` non-text en bordes/controles; `6.91:1–11.51:1` AA/AAA en textos y estados gastados/caídos).
  - Validación visual en celular real / DevTools móvil → pendiente de prueba del usuario.
