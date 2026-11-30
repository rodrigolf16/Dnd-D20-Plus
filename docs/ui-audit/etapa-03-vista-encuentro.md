# Auditoría UI/UX — Etapa 3: Vista de Encuentro / Combate (`#encounterView`) y Barra de Iniciativa

- **Etapa:** Etapa 3 de 8
- **Fecha:** 2026-11-28
- **Contexto físico confirmado:** DM con **notebook personal + TV de mesa (2 pantallas)**. Jugadores con **hojas físicas, celulares (PWA) y dados físicos**.
- **Uso real de esta vista:** Respaldo táctico del DM en la notebook y ventana flotante aparte (`?view=encounter&shell=compact`, `560×820px`) para gestionar turnos, anotar resultados de dados físicos, controlar objetivos/usos limitados y consultar compendio o historial sin bajar interminablemente la barra lateral.
- **Superficies y archivos auditados:**
  - Templates: `src/presentation/templates/shell-template.js`, `encounter-left-template.js`, `encounter-right-template.js`
  - Renderers: `src/presentation/renderers/character-renderer.js`, `turn-status-renderer.js`, `action-groups-renderer.js`, `action-card-factory.js`, `action-bonus-features-renderer.js`, `character-compendium-renderer.js`, `targets-renderer.js`, `uses-log-renderer.js`, `dice-pool-renderer.js`, `initiative-renderer.js`, `header-renderer.js`
  - Controladores: `src/presentation/controllers/combat-controls-controller.js`, `navigation-controller.js`
  - Estilos: `src/styles/layout/layout-02.css`, `layout-03.css`, `shell-drawer.css`, `src/styles/components/ui-01.css`–`ui-08.css`, `src/styles/features/feature-01.css`, `feature-10.css`, `feature-11.css`, `map-summary-dock.css`, `map-panels-v3.css`, `map-turns-v3.css`
- **Objetivo único principal de esta vista** *(regla `impeccable/distill`)*:
  > **Resolver el turno activo y registrar resultados de dados físicos en una sola pantalla cómoda, con acceso en un clic a objetivos, usos limitados, compendio e historial sin scroll infinito.**
- **Skills leídas y scripts ejecutados (con evidencia real):**
  1. `en/impeccable/reference/distill.md` y `clarify.md` (lectura completa)
  2. `en/ui-ux-pro-max/ui-ux-pro-max/scripts/search.py` (ejecutado ×5: `ux` dense panels/tables/lists, `ux` tabs/collapsible/progressive disclosure, `ux` layout/hierarchy/scroll, `ux` modal/drawer/focus, `style` combat tracker/data-dense dashboard)
  3. `en/jakubkrehel-design-skills/skills/better-layout/SKILL.md` (lectura completa)
  4. `en/vercel-web-design-guidelines/SKILL.md` + `references/command.md` (lectura completa + revisión `file:line`)
  5. `zh/review-ui-design-zh-en/review-ui-design/SKILL.md` + `references/interaction-quality.md` + **`scripts/contrast.py`** (ejecutado sobre 17 pares reales de color/opacidad CSS de `#encounterView`)
  6. `zh/7viow-ux-skills-zh/skills/7viow-ux-review/SKILL.md` + `references/severity-guide.md` (lectura completa)
  7. `es/design-system-skill-es/.claude/skills/yas-audit/SKILL.md` (lectura completa)
- **Tipo de evidencia y alcance:** Inspección directa de código fuente, DOM generado, reglas CSS y cálculo matemático de contraste WCAG vía `scripts/contrast.py` (**Comprobado**). El renderizado en vivo en Chrome en la notebook física del usuario queda marcado como **No verificado** hasta la prueba visual post-implementación.

---

## 1. Puntuación de Salud Actual (`yas-audit` · Pre-Rediseño Etapa 3)

| # | Categoría | Puntaje | Hallazgo clave comprobado |
| :--- | :--- | :---: | :--- |
| 1 | Aprovechamiento de pantalla y flujo vertical (`better-layout`) | **1/4** | La vista apila ~2.200–2.800 px a la izquierda y ~1.600–2.000 px a la derecha; el buscador `#dmCompendiumPanel` (~450 px) está incrustado **entre la ficha del personaje y sus acciones de turno**, rompiendo el flujo de combate. |
| 2 | Densidad y destilación (`impeccable/distill`) | **1/4** | Se duplican 4 bloques enteros: resumen de turno (`.turn-guide` + `.resources`), lista de combatientes (`.initiative-strip` + `Objetivos y PG`), ficha completa (`#sheetDetails` + `.notes-card`), y cabecera (`page-heading` + `.section-head` + `.char-title`). |
| 3 | Coherencia con Etapa 2 (Mapa Táctico) | **1/4** | Faltan las mejoras ya aprobadas por el usuario en Etapa 2: falta `PP` (Percepción Pasiva) en tarjetas y stats, falta etiqueta clara `Ajustar vida (PG):` + `✎ Otro`, falta selector rápido `+ Estado…`, y no muestra armas equipadas en mano ni conjuros bajo demanda. |
| 4 | Calidad técnica, accesibilidad y contraste (`vercel`, `contrast.py`, `review-ui-design`) | **2/4** | **2 bugs visuales reales** (`.active-die` sin CSS en dados y `.log-item` sin CSS en historial), HTML inválido (`<button>` anidado dentro de `<button>`), 6 combinaciones atenuadas fallan WCAG AA (`2.40:1`–`3.62:1`), y controles `< 24×24px` sin `aria-label`. |
| 5 | Adaptación a ventana flotante (`560×820px`, `?shell=compact`) | **1/4** | Al colapsar a 1 columna bajo `900px`, el DM debe bajar ~3.500 px para pasar de iniciativa a acciones, registro, dados físicos, objetivos y usos limitados. |
| **Total** | | **6/20** | **Banda: Pobre — Requiere reorganización en pantalla única (`100dvh`), eliminación de duplicados y panel secundario con pestañas.** |

---

## 2. Inventario Actual de Elementos Visibles en `#encounterView`

| Zona / Bloque actual | Archivo fuente | Alto aprox. (notebook) | Controles | ¿Indispensable en Nivel 0? | Destino propuesto |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Encabezado `.page-heading`** | `shell-template.js#L88-L99` | `~88px` | 0 (solo texto) | Parcial (solo estado + Ronda + campaña en 1 línea) | Reducir a **cabecera compacta de 1 línea (`~38px`)** con reserva para `☰` y accesos `🗺 Mapa` / `⧉ Ventana`. |
| **Tira superior `.initiative-strip`** | `shell-template.js#L101-L113` | `~86px` (`~150px` en 560px) | 4 + N chips | **Evaluar** (se duplica con `Objetivos y PG`) | **Opción A (Rec.):** Unificar en columna vertical derecha de Turnos/Objetivos (igual que Etapa 2). **Opción B:** Compactar a 1 fila delgada arriba con `CA` y `PG`. |
| **Cabecera `.section-head` + `.character-card`** | `encounter-left-template.js#L4-L56` | `~272px` | 10 (`⇩ Retrato`, `Ver ficha`, `✎`, `-5/-1/±/+1/+5`, condiciones) | **Sí (destilado)** | Fusionar `.section-head` dentro de tarjeta compacta (~130px): retrato 64px, `Ajustar vida (PG):` + `✎ Otro`, `CA/Mov/Inic/PP`, `+ Estado…`; plegar los 6 atributos `FUE–CAR`. |
| **Compendio `#dmCompendiumPanel`** | `encounter-left-template.js#L58-L83` | **`~450px`** | 9 (buscador, alcance, 7 categorías) | **No** (es consulta bajo demanda) | Mover a **Nivel 1 (Pestaña `📖 Compendio`)** y preparar para ventana independiente en Etapa 5. |
| **`.turn-guide` + `.resources`** | `encounter-left-template.js#L85-L105` | **`~270px`** | 1 (`↺ Restaurar`) + 8 bloques pasivos | **Sí, pero 1 sola franja (~36px)** | Eliminar `.turn-guide` (duplicado) y compactar `.resources` a **1 sola barra de 4 píldoras** (coherente con Etapa 2) + `↺ Restaurar`. |
| **`.action-area` (6 secciones apiladas)** | `encounter-left-template.js#L107-L169` | **`~800–1100px`** | 12–25 tarjetas grandes (`118px` c/u) | **Sí (solo la categoría activa)** | Reorganizar en **pestañas compactas** (`⚔ Armas`, `★ Clase`, `✧ Conjuros`, `📋 Estándar/Reac.`) con tarjetas bajas (~56px); mover `Rasgos pasivos` a desplegable/ficha. |
| **Registro `.log-panel`** | `encounter-left-template.js#L171-L183` | `~380px` | 2 (`Copiar`, `Limpiar`) | **No en Nivel 0 completo** | Mover a **Nivel 1 (Pestaña `📜 Registro`)** (corrigiendo CSS roto) + mini-línea opcional del último evento; ventana aparte en Etapa 5. |
| **Dados físicos `#physicalDiceCard`** | `encounter-right-template.js#L4-L67` | **`~520px`** | 14 (6 dados, mod `−/+`, fórmula, resultado, motivo, 3 botones) | **Frecuente, pero no debe tapar Objetivos** | Mover a **Nivel 1 (Pestaña `🎲 Dados físicos`)** siempre accesible en 1 clic sin desplazar la lista de turnos/objetivos; ventana aparte en Etapa 5. |
| **Objetivos `.target-card`** | `encounter-right-template.js#L69-L79` | `~450–700px` | 1 + 8 por combatiente | **Sí — crítico en combate** | Elevar al **Nivel 0** (unificado con orden de turnos o primera pestaña fija), con `CA`, `PG`, `PP`, barra y ajuste rápido claro. |
| **Usos limitados `.uses-card`** | `encounter-right-template.js#L81-L94` | `~300px` | 3 + 2–3 por contador | **Nivel 1 (1 clic)** | Mover a **Pestaña `✦ Usos y Descansos`** con contador visible en la pestaña (o acordeón bajo el actor). |
| **Tarjeta `.notes-card`** | `encounter-right-template.js#L96-L105` | `~115px` | 1 (`Ver ficha, rasgos y dotes`) | **No — 100% redundante** | **Eliminar** (repite exactamente el botón `#sheetDetails` ya presente en la cabecera del personaje). |

---

## 3. Hallazgos y Anotaciones Detalladas (Evidencia + Severidad)

> **Estado (`yas-audit`):** `Comprobado` · `Hipótesis` · `No verificado`  
> **Severidad (`7viow-ux-review`):** `Alta` · `Media` · `Baja`

### [E3-01] El buscador de compendio (`~450px`) corta a la mitad el flujo entre la ficha del PJ y sus acciones
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:** `src/presentation/templates/encounter-left-template.js#L58-L83`, `src/styles/features/map-summary-dock.css#L56-L81`
- **Flujo afectado:** `Ver estado del PJ en turno → revisar qué acciones le quedan → registrar su ataque o conjuro`
- **Problema:** `#dmCompendiumPanel` se renderiza abierto con hasta 60 tarjetas (`max-height: 310px` + cabecera + buscador + 7 botones de filtro ≈ `450px`) **justo debajo de la tarjeta del personaje y encima de las acciones del turno**. En una notebook (`680–720px` útiles), las acciones del turno quedan completamente fuera de la pantalla y el DM debe scrollear en cada turno.
- **Reparación mínima recomendada:** Sacar `#dmCompendiumPanel` del flujo principal de turno y moverlo a una **pestaña dedicada `📖 Compendio`** (Nivel 1), manteniendo intactos todos sus IDs (`#dmCompendiumSearch`, `#dmCompendiumScope`, `#dmCompendiumList`, `.comp-cat-btn`).

### [E3-02] Duplicación masiva de 4 bloques en la misma pantalla (turno, combatientes, ficha y encabezado)
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:**
  1. **Economía del turno duplicada:** `.turn-guide` (`encounter-left-template.js#L85-L92`, `turn-status-renderer.js#L21-L91`) muestra los 4 recursos en párrafo + chips, y 18px debajo `.resources` (`encounter-left-template.js#L94-L105`, `character-renderer.js#L8-L34`) vuelve a mostrar los mismos 4 recursos en 4 tarjetas pasivas (`~270px` combinados).
  2. **Lista de combatientes duplicada:** `.initiative-strip` (`shell-template.js#L101-L113`) lista a todos los combatientes arriba horizontalmente (sin `CA`, sin cifras de `PG`, sin `PP`, sin estados), mientras `.target-card` (`encounter-right-template.js#L69-L79`) vuelve a listarlos 520px abajo a la derecha (sin iniciativa ni el actor activo).
  3. **Botón de ficha duplicado:** `#sheetDetails` (`encounter-left-template.js#L11`) y `#manageFeatures` dentro de `.notes-card` (`encounter-right-template.js#L96-L105`) ejecutan exactamente el mismo handler (`combat-controls-controller.js#L63-L64`). Además `⇩ Retrato` (`#exportPortraitBtn`) ya existe dentro del modal de ficha (`#exportPortraitFromSheetBtn`).
  4. **Encabezados repetidos:** `.page-heading` (`shell-template.js#L88-L99`) repite `RONDA 1` (ya en `.initiative-strip`) y el nombre de la campaña (ya en el menú lateral); `.section-head` (`h2`) repite el nombre del personaje que vuelve a aparecer en `.char-title` (`h3`) 20px abajo.
- **Flujo afectado:** `Lectura rápida en 3 segundos → decidir acción → pasar turno`
- **Reparación mínima recomendada:** Aplicar *Say it once* (`impeccable/distill`): fusionar `.turn-guide` + `.resources` en una sola fila de 4 píldoras claras, eliminar `.notes-card`, compactar encabezados en 1 sola línea, y unificar iniciativa + objetivos en una sola lista vertical coherente con Etapa 2.

### [E3-03] La calculadora de dados físicos (`~520px`) entierra los objetivos y los usos limitados fuera de pantalla
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:** `src/presentation/templates/encounter-right-template.js#L4-L95`, `src/styles/components/ui-07.css#L115-L172`, `ui-08.css#L1-L103`
- **Flujo afectado:** `Atacar/recibir daño → ajustar PG de un enemigo o descontar un espacio de conjuro`
- **Problema:** Al colocar `#physicalDiceCard` expandida arriba de todo en `.right-column`, ocupa el 75% de la altura visible de la notebook. En consecuencia, `Objetivos y PG` queda cortada abajo y `Usos limitados y espacios` queda completamente fuera de vista (~1.000 px abajo), rompiendo también el uso en la ventana flotante compacta (`560×820px`).
- **Reparación mínima recomendada:** Convertir las herramientas de apoyo en un **panel con pestañas de altura fija (`100dvh`)**: `⚔ Objetivos` (o `Turnos y Objetivos`) visible de entrada, y a 1 clic `🎲 Dados físicos`, `✦ Usos`, `📖 Compendio` y `📜 Registro` — cada uno con scroll interno limpio sin empujar al resto.

### [E3-04] Dos bugs visuales comprobados en código actual: dados seleccionados sin resaltado e historial sin estilos
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:**
  - **Dados físicos:** `src/presentation/renderers/dice-pool-renderer.js#L9` agrega la clase `.active-die` (`btn.classList.toggle('active-die', count > 0)`), pero `src/styles/components/ui-07.css#L142,L160` solo define estilos para `.die-pick.has-qty` y `.die-pick.has-qty .die-badge`. Ningún CSS en todo el proyecto define `.active-die` → al sumar dados, el botón no cambia de color ni resalta el contador.
  - **Registro de combate:** `src/presentation/renderers/uses-log-renderer.js#L18-L23` crea filas `.log-item` con `.log-icon`, pero `src/styles/components/ui-05.css#L85-L116` solo define estilos para `.log-entry`, `.log-time` y `.log-symbol`. Ningún CSS del proyecto define `.log-item` → las filas del historial se muestran apiladas sin bordes, separación ni jerarquía visual.
- **Flujo afectado:** `Sumar dados físicos en mesa` y `Consultar qué ocurrió en turnos anteriores`
- **Reparación mínima recomendada:** Unificar las clases CSS/JS (`.active-die` / `.has-qty` y `.log-item` / `.log-entry`) al implementar el rediseño de Etapa 3.

### [E3-05] Inconsistencia de controles y vocabulario respecto al Mapa Táctico (Etapa 2)
- **Estado:** Comprobado · **Severidad:** Media
- **Evidencia:**
  - `src/presentation/templates/encounter-left-template.js#L36-L42`: botones `-5 -1 ± +1 +5` sin etiqueta `Ajustar vida (PG):` y con símbolo `±` ambiguo (en Etapa 2 se aprobó `Ajustar vida (PG):` + `✎ Otro`).
  - `src/presentation/templates/encounter-left-template.js#L51` y `character-renderer.js#L80`: muestra `PERCEPCIÓN +7` (bono de habilidad) en lugar de `PP 17` (Percepción Pasiva) usado en Etapa 2 (`dm-map-turns-panel.js#L128-L132`).
  - `src/presentation/templates/encounter-left-template.js#L54`: muestra condiciones activas pero **no tiene selector `+ Estado…`** para agregar una condición en `#encounterView` (en Etapa 2 sí existe en `dm-map-actor-vitals.js#L71-L80`).
  - `src/presentation/renderers/action-groups-renderer.js#L38-L47`: solo muestra una tarjeta genérica `Atacar con arma` que obliga a abrir modal; no lista las **armas equipadas en mano** listas para elegir ni separa `✧ Conjuros` bajo demanda como en Etapa 2.
  - `src/presentation/templates/encounter-left-template.js#L107-L169`: las 6 cajas apiladas obligan a recorrer `~900px` para ver una Reacción o Acción adicional.
- **Reparación mínima recomendada:** Replicar en `#encounterView` exactamente las mismas convenciones aprobadas por el usuario en Etapa 2 (`Ajustar vida (PG):` + `✎ Otro`, `PP`, `+ Estado…`, armas equipadas en mano visibles y conjuros al abrir su pestaña).

### [E3-06] Accesibilidad, HTML inválido, contraste WCAG y microcopy (`vercel`, `contrast.py`, `clarify`)
- **Estado:** Comprobado · **Severidad:** Media (HTML inválido y contraste AA: Alta en accesibilidad)
- **Evidencia comprobada con `scripts/contrast.py` e inspección `file:line`:**
  - **HTML inválido (`<button>` dentro de `<button>`):** `src/presentation/renderers/action-card-factory.js#L14-L36` inserta `<button class="card-delete-btn">` dentro de `<button class="action-card">`. Reemplazar el contenedor externo por un `<div>` relativo con botón principal + botón eliminar hermanos.
  - **Contraste insuficiente (WCAG AA 4.5:1 / non-text 3.0:1) medido con `scripts/contrast.py`:**
    - `.guide-chip.spent` (`ui-03.css#L81`, `opacity: 0.52` → `#758063` sobre `#21281d`): **`3.62:1` (FAIL AA)**.
    - `.action-card.exhausted small` (`ui-04.css#L109`, `opacity: 0.50` → `#585e54` sobre `#191d17`): **`2.59:1` (FAIL AA)**.
    - `.resource.used small` (`ui-04.css#L14`, `opacity: 0.56` → `#5a6055` sobre `#171b16`): **`2.69:1` (FAIL AA)**.
    - `.turn-chip.defeated-chip small` (`layout-03.css#L2`, `opacity: 0.48` → `#555b51` sobre `#1a1f18`): **`2.40:1` (FAIL AA)**.
    - `--border` (`#2b3028` / `#171b16` = **`1.29:1`**) y `--border-strong` (`#41493a` / `#171b16` = **`1.86:1`**) fallan `3.0:1` en bordes de controles interactivos.
    - *(Verificados OK: `--text` `#e8e9df` / `#171b16` = `14.24:1`; `#a6b788` / `#161a15` = `8.17:1`; `#d79687` / `#1f251c` = `6.42:1`; `#98a090` / `#191d17` = `6.32:1`; `#959c8b` / `#171b16` = `6.15:1`.)*
    - *Solución:* evitar bajar `opacity` a `0.48–0.56` sobre texto pequeño; usar color explícito `#9aa393` sobre `#141713` (`6.92:1`, validado en Etapa 2) + etiqueta textual `Gastada` / `Caído`.
  - **Áreas táctiles `< 24×24px` (WCAG 2.2):**
    - `src/styles/components/ui-06.css:116` — `.target-hp-mini button` (`height: 22px`).
    - `src/styles/components/ui-04.css:163` — `.card-delete-btn` (`~19×19px`).
    - `src/styles/components/ui-03.css:13` — `.condition-pill button` (`~12×18px`).
  - **Checklist `vercel-web-design-guidelines` (`file:line`):**
    - `src/presentation/templates/shell-template.js:108` — `#addCombatant` sin `aria-label`.
    - `src/presentation/templates/encounter-left-template.js:17,29,39,67` — `#charPortraitImg` sin `width`/`height`; `#editCharacter` y `#hpCustomBtn` sin `aria-label`; `#dmCompendiumSearch` sin `<label>`/`aria-label`.
    - `src/presentation/templates/encounter-right-template.js:26,28,52,53,75,87` — botones de icono sin `aria-label`; `#physicalResultInput` sin `inputmode="numeric"`; `#physicalResultNote` sin `aria-label`.
    - `src/presentation/renderers/targets-renderer.js:97-107` y `uses-log-renderer.js:61-87` — botones de ajuste rápido (`-5`, `-1`, `±`, `+1`, `⧉`, `🔍`, `✕`, `−`, `+`, `×`) sin `aria-label` descriptivo.
    - `src/presentation/controllers/combat-controls-controller.js:154` — `#clearLog` borra todo el historial sin confirmación ni deshacer.
    - `src/styles/components/ui-01.css`, `ui-02.css`, `ui-04.css`, `ui-06.css`, `ui-07.css`, `layout-03.css` — faltan `font-variant-numeric: tabular-nums` en cifras y `@media (prefers-reduced-motion: reduce)` en transiciones.
    - `src/styles/features/feature-02.css:16` — `transition: 0.2s` (shorthand implícito de `all`).
  - **Microcopy (`clarify.md`):** `±`, `⚙`, `⧉`, `MOV. REST.`, `Sin marca` (ruido visual repetido en cada fila de objetivo sin marca) y textos largos redundantes en subtítulos de grupos de acción.

---

## 4. Evaluación Específica: Barra Superior de Iniciativa y Encabezado de Campaña en `#encounterView`

| Componente | Diagnóstico actual en `#encounterView` | Propuesta |
| :--- | :--- | :--- |
| **Encabezado `.page-heading`** (`~88px`) | Ocupa casi 90 px en notebook repitiendo `RONDA N` y el nombre de la campaña con tipografía de portada (`32px`) y un subtítulo informativo estático. Ya se oculta en `?shell=compact`. | **Compactar a 1 barra fina (`~38px`)** con reserva izquierda para `☰`: `● En curso · Ronda 1 · Las Grietas de Aethelgard` + botones rápidos `🗺 Mapa` y `⧉ Ventana aparte`. Ahorra `~50px` sin perder orientación. |
| **Barra superior `.initiative-strip`** (`~86px` / `~150px` en ventana flotante) | Hoy duplica a `Objetivos y PG`, muestra menos información (sin `CA`, sin números de `PG`, sin `PP`, sin estados) y genera scroll horizontal incómodo en combates medianos o en ventana flotante `560px`. | **Opción A (Recomendada):** Reemplazar la tira horizontal en `#encounterView` por la **misma Columna Derecha vertical unificada de Turnos y Objetivos** (coherente 100% con el Mapa Táctico de Etapa 2: Iniciativa, Nombre, `CA`, barra + `PG`, `PP`, condiciones, marca, ajuste rápido de PG y botón único `Siguiente turno →`). En ventana flotante angosta (`< 960px`) se convierte en la pestaña principal `⚔ Turnos`.<br>**Opción B:** Conservar la tira superior `.initiative-strip` en `#encounterView` haciéndola más compacta (~52px, añadiendo `CA` y `PG`) y dejar `Objetivos` solo como pestaña del panel derecho. |

---

## 5. Propuesta de Destilación en 3 Niveles (`impeccable/distill`)

### Nivel 0 — SIEMPRE VISIBLE (Pantalla única `100dvh`, sin scroll infinito de página)
1. **Cabecera mínima (1 línea, `~38px`, con margen izquierdo `44px` para `☰`):**
   - Estado en vivo (`● En curso / Ⅱ En pausa`) · `Ronda N` · Nombre de campaña · Accesos rápidos `🗺 Volver al mapa` y `⧉ Ventana aparte`.
   - Banners contextuales solo cuando están activos: `Modo intercambio`, `Modo inspección` y `📱 Acción recibida del celular`.
2. **Columna Principal — Turno Activo (Izquierda/Centro, altura controlada con scroll interno solo en acciones):**
   - **Ficha viva compacta (~125px):** Retrato `64×64px` (con insignia de nivel/PNJ), Nombre + Especie/Clase/Jugador + botones `✎ Editar` y `📋 Ficha`, barra de `PG` + etiqueta clara **`Ajustar vida (PG):`** (`-5 / -1 / +1 / +5 / ✎ Otro`), 4 datos clave (`CA`, `Mov. restante`, `Iniciativa`, **`PP`**), chips de condiciones activas + selector **`+ Estado…`**, y acordeón cerrado `▸ Atributos (FUE–CAR) y pasivos`.
   - **Economía del turno (1 franja compacta de 4 píldoras + `↺ Restaurar`):** `● Acción`, `▲ Adicional`, `✦ Reacción`, `⌁ Mov. X/Y m` (contraste AA garantizado en estado gastado).
   - **Acciones del turno (conmutador claro de pestañas — coherente con Etapa 2):**
     - `⚔ Armas y Ataque` (armas equipadas en mano listas para registrar tirada física con 1 clic + Ataque adicional/Mellar; no equipadas plegadas en `<details>`).
     - `★ Clase y Adic.` (Furia, Marca del cazador, Forma grande, Forma salvaje, Acción astuta, Puntería certera, Poción, mano secundaria, rasgos activables y `＋ Personalizada`).
     - `✧ Conjuros` (**bajo demanda al abrir la pestaña**, igual que Etapa 2).
     - `📋 Estándar y Reac.` (Desplazarse, Ataque de oportunidad y acciones estándar 2024).
3. **Columna Derecha — Lista Vertical de Turnos y Objetivos (`~310px` en notebook; pestaña en ventana `560px`):**
   - Cabecera `TURNOS Y OBJETIVOS · R1` + `[＋]` `[✎]` `[⇄]`.
   - Lista vertical unificada con: Iniciativa, Nombre (`▶` turno / `👁` viendo / `◎` objetivo seleccionado), `CA`, barra + `PG`, `PP`, estado/marca, y controles rápidos al seleccionar o expandir (`-5 / -1 / ✎ / +1`, `Derrotado`, clonar/imagen/quitar en enemigos).
   - **Pie fijo (acción primaria única):** botón **`Siguiente turno →`**.

### Nivel 1 — PESTAÑAS DE HERRAMIENTAS DE MESA (1 clic, dentro de la misma pantalla sin scroll de página)
En un **Panel de Mesa con Pestañas** (ubicado como columna central/derecha en notebook o como pestañas superiores en la ventana flotante `560×820px`):
- **`🎲 Dados físicos`:** Selector `d20`–`d4` (con resaltado `.active-die` corregido), modificador `−/+`, fórmula total, campo de resultado físico + motivo + `Anotar resultado ✓`, `− Daño objetivo`, `＋ Curar`, y último resultado.
- **`✦ Usos y Descansos`:** `Descanso corto`, `Descanso largo`, `＋ Contador` y lista de espacios/usos limitados con `−` / `+` accesibles (≥ 26×26px).
- **`📖 Compendio`:** Buscador completo de ficha (`Personaje actual / Toda la party` + filtros por categoría), fuera del camino del combate.
- **`📜 Registro`:** Historial de combate estilizado (bug `.log-item` corregido) + `Copiar historial` + `Limpiar` (con confirmación).

### Nivel 2 — OTRAS VISTAS / MODALES / VENTANAS DESACOPLABLES (Etapa 5)
- **Modal `📋 Ficha completa`:** Hoja detallada, atributos, salvaciones, habilidades, exportación de retrato (`⇩ Retrato` queda ahí sin ensuciar la cabecera).
- **Ventanas desacoplables de Etapa 5:** En la Etapa 5, las pestañas `📖 Compendio` y `🎲 Dados + 📜 Registro` podrán desprenderse en sus propias ventanas independientes (`?view=compendium`, `?view=dice-log`), reutilizando exactamente los mismos bloques modulares.
- **Eliminado por redundante:** `.notes-card`, `.turn-guide` (absorbido en la barra única de economía), repetición `h2`/`h3` del nombre del personaje y bloque de portada `.page-heading` gigante.

---

## 6. Wireframes Conceptuales

### 6.1 Notebook DM (`1280×680`–`1366×690`, pantalla única `100dvh`, sin scroll de página)
```text
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│ [☰]  ● En curso · Ronda 1 · Las Grietas de Aethelgard              [🗺 Mapa] [⧉ Ventana aparte] │
├──────────────────────────────────────────┬────────────────────────────┬─────────────────────────┤
│ TURNO ACTUAL                             │ [🎲 Dados|✦Usos|📖Comp|📜Log]│ TURNOS · R1 [＋][✎][⇄] │
│ ┌──────────────────────────────────────┐ ├────────────────────────────┤ ┌─────────────────────┐ │
│ │ [64] Khael · Nv.5      [✎] [📋Ficha] │ │  (Pestaña activa en 1 clic │ │▶18 Khael      CA 17 │ │
│ │      Elfo · Explorador · Jug: Rodri  │ │   sin empujar el combate)  │ │ ████████░ 53/63 PG  │ │
│ │ PG 53/63 ██████████░░                │ │                            │ │ ◎ Marca      PP 17  │ │
│ │ Ajustar vida (PG):                   │ │ Ej. 🎲 DADOS FÍSICOS:      │ └─────────────────────┘ │
│ │ [-5] [-1] [+1] [+5] [✎ Otro]         │ │ [d20:1][d12:0][d10:0]      │ ┌─────────────────────┐ │
│ │ CA 17 · Mov 10,5m · Inic +12 · PP 17 │ │ [d8 :1][d6 :1][d4 :0]      │ │ 15 Lyra       CA 15 │ │
│ │ [◎ Marca ×] [+ Estado…            ▾] │ │ Mod: [-][+4][+]            │ │ █████████ 31/31 PG  │ │
│ │ ▸ Atributos (FUE–CAR) y pasivos      │ │ Tirar: 1d20 + 1d8 + 1d6 +4 │ │ ✓ Normal     PP 14  │ │
│ └──────────────────────────────────────┘ │ Resultado: [ 21 ] [Motivo] │ └─────────────────────┘ │
│ ●Acción  ▲Adic.  ✦Reac.  ⌁10,5m  [↺]    │ [ Anotar resultado ✓ ]     │ ┌─────────────────────┐ │
│                                          │ [ - Daño obj. ][ + Curar ] │ │ 12 Goblin #1  CA 13 │ │
│ [⚔ Armas][★ Clase][✧ Conj.][📋 Estándar] │                            │ │ ████░░░░░  4/10 PG  │ │
│ ┌──────────────────────────────────────┐ │ Último: 21 · Arco largo    │ │ 🎯 Objetivo  PP 9   │ │
│ │ ⚔ Arco largo (En mano)    +7 · 1d8+4 │ │                            │ │ [-5][-1][✎][+1] [✓] │ │
│ │   Alcance 45/180 m · Maestría: Ralen.│ │ (En 1 clic cambiás a:      │ └─────────────────────┘ │
│ ├──────────────────────────────────────┤ │  ✦ Usos y Descansos        │ ┌─────────────────────┐ │
│ │ ⚔ Espada corta (En mano)  +7 · 1d6+4 │ │  📖 Compendio completo     │ │  9 Orco jefe  CA 16 │ │
│ │   Ligera · Maestría: Vex             │ │  📜 Registro de combate)   │ │ ███████░░ 28/40 PG  │ │
│ ├──────────────────────────────────────┤ │                            │ │ Herido       PP 11  │ │
│ │ ⚔ Atacar / Continuar (2/2 ataques)   │ │                            │ └─────────────────────┘ │
│ │ ▸ Otras armas en mochila (1)         │ │                            ├─────────────────────────┤
│ └──────────────────────────────────────┘ │                            │ [  Siguiente turno →  ] │
└──────────────────────────────────────────┴────────────────────────────┴─────────────────────────┘
```

### 6.2 Ventana Flotante Compacta (`?view=encounter&shell=compact`, `560×820px`)
```text
┌──────────────────────────────────────────────────────────┐
│ [☰]  Ronda 1 · ▶ Khael (53/63 PG · CA 17 · PP 17)        │
├──────────────────────────────────────────────────────────┤
│ [⚔ Turno][👥 Turnos/Obj][🎲 Dados][✦ Usos][📖][📜]       │
├──────────────────────────────────────────────────────────┤
│  (Muestra la pestaña elegida a pantalla completa con     │
│   scroll interno limpio — CERO scroll de 3.500 px)       │
│                                                          │
│  • En [⚔ Turno]: Ficha viva + 4 píldoras economía +      │
│    pestañas Armas / Clase / Conjuros / Estándar.         │
│  • En [👥 Turnos/Obj]: Lista vertical completa con PG,   │
│    CA, PP, ajuste rápido, marcar objetivo, + Enemigo.    │
│  • En [🎲 Dados]: Calculadora física + aplicar daño.     │
│  • En [✦ Usos] / [📖] / [📜]: Acceso instantáneo.        │
├──────────────────────────────────────────────────────────┤
│  [↺ Turno] [✎ Inic.]               [ Siguiente turno → ] │
└──────────────────────────────────────────────────────────┘
```

---

## 7. Hallazgos Positivos (Qué Conservar Intacto · `yas-audit` / `review-ui-design`)

1. **Flujo de dados físicos (`#physicalDiceCard` + modales de acción):** Calcular cantidades exactas a tirar en mesa (`2d6+1d4+5`) y anotar el resultado real obtenido para descontar PG o curar al objetivo seleccionado encaja perfecto con la mesa física del usuario.
2. **Banners contextuales de alta claridad (`#swapBanner`, `#inspectBanner`, `#mobileActionBanner`):** El aviso cuando un jugador elige una acción desde el celular PWA y permite anotar su dado físico en 1 clic es muy valioso; se mantiene intacto.
3. **Compendio filtrable por `Personaje actual / Toda la party`:** La lógica de búsqueda normalizada sin tildes y las 7 categorías (`character-compendium-renderer.js`) es rápida y completa; solo necesita salir del medio del combate y pasar a su propia pestaña.
4. **Reglas D&D 2024 integradas en el turno:** Ataque adicional, Mellar (Nick), Mano secundaria, Marca del cazador gratuita, Furia, Forma grande, Forma salvaje y Puntería certera están muy bien modeladas en dominio y se preservan al 100%.

---

## 8. Hipótesis y Aspectos No Verificados (`yas-audit`)

- **Hipótesis 1:** En notebook `1280×680`–`1366×690`, el layout de **3 zonas** (`Turno activo ~42%` | `Mesa con pestañas ~32%` | `Turnos y Objetivos ~26%`) permitirá resolver un turno completo, anotar dados físicos y gestionar enemigos sin mover el scroll principal del navegador. *Cómo verificar:* probar en Chrome real a `1280×720` y `1366×768` tras implementar.
- **Hipótesis 2:** Unificar la barra superior de iniciativa con `Objetivos y PG` reducirá errores de clic (hoy clicar arriba inspecciona y clicar abajo selecciona objetivo) si cada tarjeta distingue claramente **clic en tarjeta = ver ficha / inspeccionar** y botón dedicado **`🎯 Objetivo`** (o clic en enemigo = objetivo) para apuntar daño. *Cómo verificar:* validar en prueba de uso real en Chrome.
- **No verificado:** Comportamiento real en la resolución exacta de la notebook del DM y legibilidad de la ventana flotante de `560×820px` con un combate real de 6–8 combatientes.

---

## 9. Criterios de Aceptación para Implementación de Etapa 3

- [x] **Ventana única `100dvh` sin scroll infinito de página** tanto en vista completa de notebook como en ventana flotante compacta (`?view=encounter&shell=compact`).
- [x] **Coherencia visual y de controles con Etapa 2:** `Ajustar vida (PG):` + `✎ Otro`, `PP` (Percepción Pasiva), selector `+ Estado…`, armas equipadas en mano visibles de entrada y conjuros al tildar su pestaña.
- [x] **Corrección de bugs y accesibilidad:** `.active-die` en dados físicos, `.log-item` en historial, eliminar `<button>` anidado dentro de `<button>`, contraste WCAG AA ≥ 4.5:1 en estados gastados/caídos, botones ≥ 24×24px, `tabular-nums`, `aria-label` completos y confirmación al limpiar historial.
- [x] **0 regresiones en IDs DOM y flujos:** Todos los IDs usados por `combat-controls-controller.js`, `action-modal-controller.js`, `navigation-controller.js`, `mobile-sync-controller.js` y todos los renderers siguen existiendo y funcionando (`388` IDs verificados, `0` faltantes).
- [x] **Clean Architecture:** Todo archivo nuevo o modificado ≤ 200 líneas y `python .agents/skills/clean-architecture/scripts/verify-standards.py` con salida `0` (`227` archivos, máx. `199` líneas).

---

## 10. Decisiones Pendientes del Usuario (Antes de Modificar `src/`)

1. **Orden de iniciativa y lista de objetivos en la vista de Encuentro:**
   - ¿Preferís **unificar la barra superior de iniciativa con la lista de Objetivos en una sola columna vertical a la derecha** (igual que en el Mapa Táctico, con CA, PG, PP, estados y el botón `Siguiente turno →` abajo) — eliminando la tira horizontal repetida — o preferís **conservar la barra horizontal de iniciativa arriba** (más fina, agregando CA y PG)?
2. **Distribución de las herramientas de apoyo (Dados físicos, Usos limitados, Compendio y Registro):**
   - En la notebook, ¿preferís un **panel central con 4 pestañas** (`🎲 Dados físicos`, `✦ Usos`, `📖 Compendio`, `📜 Registro`) siempre al alcance en 1 clic al lado del turno activo (layout de 3 columnas), o preferís **2 columnas más anchas** (Izquierda: Turno activo · Derecha: pestañas con Objetivos, Dados, Usos, Compendio y Registro)?
3. **Cómo mostrar las acciones del personaje en turno:**
   - ¿Querés organizar las acciones en **4 pestañas compactas** igual que el Mapa Táctico (`⚔ Armas en mano`, `★ Clase y Adic.`, `✧ Conjuros` al tocarla, `📋 Estándar y Reac.`), o preferís ver una **lista compacta con todas las categorías apiladas** pero más finas y plegables?


---

## 11. Decisiones Confirmadas del Usuario y Cierre de Etapa 3 (2026-11-28)

- **Decisión 1 (Columna derecha unificada de Turnos y Objetivos):** Se ocultó la tira horizontal superior repetida en `#encounterView` y se unificó el orden de iniciativa con la lista de objetivos en la **Columna Derecha vertical** (`#encTurnsPanel`), con Iniciativa, Nombre (`▶` turno / `👁` inspección), `CA`, barra + `PG`, `PP`, estado/marca, botón `🎯` para elegir objetivo, ajuste rápido (`-5 / -1 / ✎ / +1`), acciones de enemigo (`Caído`, clonar, imagen, quitar) y botón único **`Siguiente turno →`** en el pie fijo.
- **Decisión 2 (3 columnas en notebook + modo pestañas en ventana flotante):** Se implementó layout `100dvh` sin scroll de página con **Columna Izquierda** (Turno actual), **Columna Central** (panel con 4 pestañas: `🎲 Dados`, `✦ Usos`, `📖 Compendio`, `📜 Registro`, con contadores vivos) y **Columna Derecha** (Turnos y Objetivos). En ventana flotante angosta (`?view=encounter&shell=compact` o `≤ 980px`) se convierte automáticamente en selector superior de pestañas + pie fijo `↺ Turno · ✎ Inic. · Siguiente turno →`.
- **Decisión 3 (Acciones del turno en 4 pestañas compactas coherentes con Etapa 2):** `⚔ Armas` (armas equipadas en mano que pre-seleccionan el arma al abrir el modal de dados físicos, y mochila plegada en `<details>`), `★ Clase y Adic.`, `✧ Conjuros` (bajo demanda con listado directo por tipo de acción) y `📋 Estándar y Reac.`. Se compactó el encabezado de campaña a 1 línea con accesos `🗺 Mapa` y `⧉ Ventana`, se fusionó `.turn-guide` + `.resources` en una sola franja de 4 píldoras, se eliminó la tarjeta redundante `.notes-card`, y se sumaron `Ajustar vida (PG):` + `✎ Otro`, `PP` y selector `+ Estado…`.
- **Bugs y accesibilidad corregidos:** resaltado de dados físicos seleccionados (`.active-die` / `.has-qty`), actualización en vivo de `#rollResult`, estilizado completo de filas del historial (`.log-item`), eliminación de `<button>` anidado dentro de `<button>` en tarjetas borrables, confirmación al limpiar historial, botones ≥ `24×24px`, `aria-label` completos, `tabular-nums`, `prefers-reduced-motion`, y contraste WCAG AA/AAA verificado con `scripts/contrast.py` (`6.92:1`, `7.34:1`, `7.26:1`, `11.03:1`).
- **Verificación de cierre:**
  - `python .agents/skills/clean-architecture/scripts/verify-standards.py` → **PASSED** (`227` archivos, máx. `199` líneas, `0` errores).
  - Verificación de IDs DOM del DM → **`388` IDs verificados, `0` faltantes**.
  - Validación visual en Chrome real → pendiente de prueba del usuario al recargar la extensión.
