# Auditoría UI/UX — Etapa 1: Extension Popup, Arquitectura de Ventanas y Shell DM

- **Etapa:** Etapa 1 de 8
- **Fecha:** 2026-11-28
- **Contexto físico confirmado:** DM con **notebook personal + TV de mesa (2 pantallas)**. Jugadores con **hojas físicas, celulares (PWA) y dados físicos**.
- **Superficies auditadas:**
  - Extension Popup: `src/extension/popup/popup.html`, `popup.js`, `popup.css`
  - Gestor de Ventanas / Extensión: `src/extension/background.js`, `src/infrastructure/extension/chrome-bridge.js`
  - Shell DM Global: `src/presentation/templates/shell-template.js`, `src/presentation/renderers/header-renderer.js`, `src/presentation/controllers/navigation-controller.js`, `src/styles/base/tokens-reset.css`, `src/styles/layout/layout-01.css`, `layout-02.css`, `src/styles/features/bg3-hotbar.css`
- **Objetivo único principal de esta capa:**
  - **Popup:** Lanzar y controlar el espacio de trabajo de 2 pantallas en ≤ 2 clics, viendo el estado vivo de la mesa.
  - **Shell DM:** Dar navegación instantánea entre vistas y acceso ordenado a utilidades, devolviendo el máximo espacio real de la notebook al contenido activo.
- **Skills aplicadas:** `impeccable` (`distill.md`, `audit.md`), `7viow-ux-review`, `yas-audit`, `web-design-guidelines`, `dads-design-system-ja`.
- **Tipo de evidencia:** Inspección directa de código fuente y CSS (**Comprobado**). Contraste/renderizado en vivo en resolución real de notebook queda marcado como **No verificado** hasta la validación visual post-implementación.

---

## 1. Puntuación de Salud Actual (Pre-Overhaul · Etapa 1)

| # | Dimensión | Puntaje | Hallazgo clave comprobado |
| :--- | :--- | :---: | :--- |
| 1 | Densidad / Información mínima (`distill`) | **1/4** | Sidebar fija de `232px` + Topbar + Page Heading + botones duplicados hasta 3× consumen demasiado espacio en una notebook. |
| 2 | Arquitectura de ventanas (2 pantallas) | **1/4** | El Popup solo abre pestañas (y duplica algunas). No existe lanzamiento de ventana limpia (`type: 'popup'`) para TV ni preset de 2 pantallas. |
| 3 | Jerarquía de navegación | **2/4** | La Sidebar mezcla 2 vistas reales (`Mapa`, `Encuentro`) con 3 botones que solo abren modales (`Personajes`, `Nivel20`, `Manuales`). |
| 4 | Accesibilidad y teclado | **2/4** | Faltan estilos `:focus-visible` globales, `aria-current`, `aria-hidden` en emojis decorativos y atajos para chrome colapsable. |
| 5 | Coherencia de estado en vivo | **1/4** | El Popup no muestra ronda/turno, si el TV está abierto, ni si la sala móvil está activa. |
| **Total** | | **7/20** | **Banda: Pobre — Requiere reestructuración estructural antes de pulido visual.** |

---

## 2. Inventario Actual de Controles Visibles (Antes de Destilar)

### 2.1 Extension Popup (`popup.html`, ancho `320px`)
| Bloque | Controles | ¿Indispensable en Nivel 0? | Destino propuesto |
| :--- | :---: | :---: | :--- |
| Cabecera (`Ronda — Panel DM`) | 0 (texto) | Parcial (faltan datos vivos) | Convertir en **barra compacta con estado vivo** (Ronda · Turno · TV · Celulares) |
| Stack de 5 botones idénticos | 5 | No (3 abren la misma `index.html`) | 1 CTA principal **«Iniciar Mesa 2 Pantallas»** + grilla compacta 2×2 por acción |
| Caja `Nivel20` con párrafo largo | 1 + párrafo | Solo si estás en `nivel20.com` | Contextual: expandida solo en `nivel20.com`; botón compacto de 1 línea fuera de Nivel20 |

### 2.2 Shell DM Global (`shell-template.js`)
| Bloque | Espacio que ocupa | Controles | Duplicaciones comprobadas | Destino propuesto |
| :--- | :--- | :---: | :--- | :--- |
| **Sidebar fija** (`.sidebar`) | **`232px` de ancho × `100vh`** | 8 | `Nivel20` (×2), `Ajustes` (×3), nombre campaña (×3), `PHB 2024` (×2) | **Eliminar sidebar fija** → subir navegación real a barra superior de `44px` |
| **Topbar** (`.topbar`) | `64px` alto (`46px` en mapa) | 7 + breadcrumb | Badge estático `PHB 2024 · Dados físicos`, `Nivel20`, `Ajustes` | Convertir en **Barra de Comando única de `44px`** (Vistas + Estado + TV + Celulares + Menú `Ventanas` + Menú `Más`) |
| **Page Heading** (`.page-heading`) | `~96px` alto en Encuentro (`none` en Mapa) | 1 (`Pausar`) | Repite `CAMPAÑA`, `RONDA` y subtítulo largo | **Eliminar bloque** → integrar `Pausar/Reanudar` en la pill de estado de la barra de `44px` |
| **Initiative Strip** (`.initiative-strip`) | `64px–140px` alto | 4 + lista chips | Siempre visible incluso si el DM solo configura el mapa | Hacerla **colapsable** con toggle rápido (`I`) en Etapa 1 (rediseño profundo en Etapa 3) |

**Ahorro inmediato en pantalla de notebook (1366×768 o 1920×1080 al 150% = 1280×720 efectivos):**
- **Ancho ganado para el tablero/combate:** **`+232px`** (~18% más ancho útil horizontal).
- **Alto ganado en vista Encuentro:** **`+116px`** (eliminando `page-heading` y bajando topbar de `64px` a `44px`).
- **Controles permanentes de Shell reducidos:** de **16 botones/badges fijos** (Sidebar + Topbar + Heading) a **6 controles claros en Nivel 0** + **2 menús desplegables** (`Ventanas` y `Más`).

---

## 3. Anotaciones y Hallazgos Detallados (Evidencia en Código)

### [E1-01] Sin soporte de ventanas limpias ni preset de 2 pantallas (Notebook + TV)
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:** `src/extension/popup/popup.html#L17-L23`, `src/extension/background.js#L16-L46`
- **Flujo afectado:** `Abrir extensión → preparar mesa (TV + notebook) → jugar`
- **Problema:**
  - Hoy el DM debe abrir por separado el Mapa DM y el Mapa Jugadores como **pestañas normales**, arrastrar una pestaña a otra ventana para llevarla al TV y luego ocultar barras manualmente.
  - Además, `RONDA_OPEN_DM_MAP_TAB` (`background.js#L34`) y `RONDA_OPEN_MOBILE_GUIDE_TAB` (`background.js#L43`) usan `chrome.tabs.create` directo sin buscar pestañas existentes, creando **duplicados** si se vuelve a tocar el botón.
- **Reparación mínima recomendada:**
  - Agregar `openOrFocusPopupWindow` usando `chrome.windows.create({ type: 'popup', url, width, height })` para que el **Mapa TV** (y futuras ventanas divididas de Etapa 5) abra en una ventana limpia sin barra de pestañas ni marcadores.
  - Agregar acción **«Iniciar Mesa 2 Pantallas»**: abre/enfoca `Mapa DM` en la notebook y lanza/enfoca `player-map.html` en ventana `popup` limpia lista para el TV.
  - Deduplicar todas las aperturas (si ya está abierta la ventana/pestaña, enfocarla).

### [E1-02] Popup ciego al estado actual de la partida
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:** `src/extension/popup/popup.html#L9-L29`, `src/extension/popup/popup.js#L1-L66`
- **Problema:** Al abrir el popup no se sabe en qué ronda/turno está la mesa, si el TV de jugadores está abierto o compartiendo/oculto, ni si la sala móvil tiene celulares conectados.
- **Reparación mínima recomendada:** Leer un snapshot liviano desde `chrome.storage.local` + `chrome.tabs.query` al abrir el popup para mostrar una **píldora de estado de 1 línea** (ej. `Ronda 2 · Turno: Khael`, `TV: Abierto`, `Sala: HYDRA1`).

### [E1-03] Sidebar fija de `232px` con falsos destinos de navegación y 3× duplicación
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:** `src/styles/base/tokens-reset.css#L78-L95`, `src/presentation/templates/shell-template.js#L3-L66`, `src/presentation/controllers/navigation-controller.js#L35-L53`, `src/presentation/renderers/header-renderer.js#L11-L23`
- **Problema:**
  - `Personajes`, `Nivel20` y `Manuales` en el sidebar lucen como vistas de página completa pero solo abren `<dialog>` (`importDialog`, `nivel20Dialog`, `manualDialog`).
  - `Ajustes` aparece **3 veces** (`#campaignBtn`, `#userOptionsBtn`, `#settingsBtnTop`).
  - `Nivel20` aparece **2 veces** (`#nivel20Nav`, `#nivel20TopBtn`).
  - El nombre de la campaña aparece **3 veces** (`#campaignSidebarName`, `#breadcrumbName`, `#campaignTitle`).
  - `PHB 2024 · Dados físicos` aparece **2 veces** sin ninguna función interactiva.
  - Todo esto retiene `232px` fijos a la izquierda en la notebook.
- **Reparación mínima recomendada:** Eliminar `.sidebar` y `.page-heading`, unificando la navegación y controles globales en una **Command Bar superior de `44px`** con 2 desplegables contextuales (`◫ Ventanas` y `☰ Más`).

### [E1-04] `index.html` no tiene modo compacto para Chrome Side Panel ni ventanas divididas
- **Estado:** Comprobado · **Severidad:** Alta
- **Evidencia:** `src/presentation/main.js#L91-L92`, `src/styles/features/feature-11.css#L1-L25`
- **Problema:** Solo existe `?view=encounter|map`. Cuando se abre en el Side Panel (~360–420px) o en una ventana flotante angosta, se renderiza todo el shell de escritorio (topbar con wrap, botones de escritorio, tira de iniciativa completa).
- **Reparación mínima recomendada:** Soportar parámetro `?shell=compact` (y detección automática en anchos ≤ 540px) que aplica un shell mínimo de 1 sola fila pensado para Side Panel / ventana acoplada.

### [E1-05] Acciones secundarias compiten visualmente con acciones críticas de mesa en la Topbar
- **Estado:** Comprobado · **Severidad:** Media
- **Evidencia:** `shell-template.js#L51-L65`
- **Problema:** `Copiar estado` usa clase `.invite-btn` (prominencia visual igual o mayor a `Celulares`), mientras `Ayuda ?`, `Ajustes ⚙` y `Nivel20` ocupan lugar permanente aunque se usen 1 vez por sesión.
- **Reparación mínima recomendada:**
  - **Nivel 0 (visible en barra `44px`):** Switcher `Mapa [1] | Combate [2]` · Estado `Ronda / Pausa` · `📺 TV` · `📱 Celulares` · `◫ Ventanas ▾` · `☰ Más ▾`.
  - **Nivel 1 (menú desplegable `☰ Más`):** `Personajes / Importar`, `Sincronizar Nivel20`, `Enlace Nivel20`, `Manuales`, `Copiar orden de iniciativa`, `Guía rápida`, `Ajustes y reinicio`.
  - **Nivel 1 (menú desplegable `◫ Ventanas`):** `Iniciar Mesa 2 Pantallas`, `Abrir Mapa TV (ventana limpia)`, `Abrir Combate en ventana aparte`, `Abrir Panel Lateral`, `Probar Guía Móvil` — y listo para añadir los pop-outs de Etapa 5 (`Dados + Log`, `Compendio`, `Reserva`).

### [E1-06] Accesibilidad de foco y semántica de navegación
- **Estado:** Comprobado · **Severidad:** Media
- **Evidencia:** `shell-template.js#L9-L23`, `popup.css#L44-L69`, `tokens-reset.css`
- **Problema:** Sin `:focus-visible` consistente, botones de navegación sin `aria-current="page"`, emojis decorativos sin `aria-hidden="true"`, menús futuros deberán soportar `Escape` y clic fuera para cerrar.
- **Reparación mínima recomendada:** Agregar `:focus-visible` global con alto contraste (`2px solid var(--green)`), `aria-current` dinámico en switcher de vista, `aria-expanded` / `aria-haspopup="menu"` en desplegables y cierre con `Escape`.

---

## 4. Diseño Destilado Propuesto (Wireframes Conceptuales)

### 4.1 Nuevo Extension Popup (`330px`)
```text
┌──────────────────────────────────────────────┐
│ [R] Ronda DM          ● R1 · Turno: Khael    │
│     TV: Cerrado · Celulares: Offline         │
├──────────────────────────────────────────────┤
│  [ 🖥  Iniciar Mesa 2 Pantallas (DM + TV) ]  │  ← CTA único principal
├──────────────────────────────────────────────┤
│  [ 🗺 Mapa DM ]        [ 📺 Mapa TV limpio ] │  ← Grilla 2×2 por acción
│  [ ⚔ Combate  ]        [ ◫ Panel Lateral   ] │
├──────────────────────────────────────────────┤
│  ▸ Dividir ventanas y herramientas           │  ← <details> Nivel 1
│    · Combate en ventana flotante             │
│    · Guía Móvil (vista previa 430×840)       │
├──────────────────────────────────────────────┤
│  ⟳ Sincronizar Nivel20   (compacto / vivo)   │  ← Expandido solo si tab = nivel20.com
└──────────────────────────────────────────────┘
```

### 4.2 Nueva Barra Superior Única DM (`44px`, sin Sidebar fija ni Page Heading)
```text
┌────────────────────────────────────────────────────────────────────────────┐
│ [R] [ 🗺 Mapa 1 | ⚔ Combate 2 ]   ● R1 · Aethelgard Ⅱ   [📺 TV] [📱] [◫ ▾] [☰ ▾] │
└────────────────────────────────────────────────────────────────────────────┘
│  (Tira de iniciativa compacta y colapsable con tecla [I] o botón ▾)        │
└────────────────────────────────────────────────────────────────────────────┘
│                       100% DEL ANCHO DE LA NOTEBOOK                        │
```

---

## 5. Criterios de Aceptación para Aprobar e Implementar Etapa 1

- [ ] **0 regresiones funcionales:** Todos los IDs y eventos existentes (`#mapNav`, `#encounterNav`, `#mobileSyncTopBtn`, `#syncNivel20TabBtn`, `#settingsBtnTop`, `#helpBtn`, `#shareBtn`, `#finishBtn`, `#charactersNav`, `#manualsNav`, `#nivel20Nav`, etc.) siguen conectados o migrados limpiamente sin romper controladores ni modales.
- [ ] **Ganancia real de espacio:** Sidebar fija de `232px` eliminada; barra superior única de `44px`; tira de iniciativa colapsable (`I`).
- [ ] **2 pantallas en 1 clic:** Desde Popup o menú `◫ Ventanas`, abrir **Mapa TV** en ventana popup limpia (`chrome.windows.create({ type: 'popup' })`) sin duplicar ventanas abiertas.
- [ ] **Popup informativo:** Muestra estado actual de la partida (ronda, turno activo, sala móvil, ventanas abiertas) y adapta la sección de Nivel20 según la pestaña activa.
- [ ] **Clean Architecture:** Todo archivo nuevo o editado ≤ 200 líneas y `python .agents/skills/clean-architecture/scripts/verify-standards.py` con salida `0`.

---

## 6. Preguntas Rápidas Antes de Tocar Código en Etapa 1

1. **Barra lateral (`232px`) → Barra superior única (`44px`):** ¿Estás 100% de acuerdo en eliminar la sidebar fija de la izquierda para ganar esos `+232px` horizontales en la notebook?
2. **Ventana del TV de mesa (`player-map.html`):** ¿Preferís que se abra por defecto como **ventana limpia sin barra de pestañas/URL (`type: 'popup'`)** para arrastrarla directo al TV y poner `F` (pantalla completa), o preferís pestaña normal?
3. **Tira de iniciativa:** Cuando estás en el Mapa Táctico, ¿querés que empiece **visible compacta con botón para plegar (`I`)**, o **plegada por defecto** mostrando solo el turno activo en la barra superior?


---

## 7. Decisiones Confirmadas del Usuario y Cierre de Etapa 1

- **Decisión 1 (Shell):** Se **eliminó la Topbar** por completo y la **Sidebar quedó oculta/plegable como Drawer** mediante botón flotante `☰` (top-left) y atajo `M` / `Esc`.
- **Decisión 2 (Popup / 2 Pantallas + Dirección para Etapa 2):**
  - Se actualizó el **Extension Popup** (`popup.html/js/css`) con estado vivo (`Ronda · Turno · TV · Celulares`), botón **«Iniciar Mesa 2 Pantallas (DM + TV)»**, grilla 2×2 por acción, desplegable **Dividir ventanas** y caja **Nivel20** contextual.
  - Se actualizó `background.js` para abrir **Mapa TV** y vistas flotantes en ventanas limpias `type: 'popup'` sin duplicar pestañas.
  - **Visión confirmada para Etapa 2 (Mapa Táctico DM):**
    - **Centro:** máximo espacio real para el mapa.
    - **Costado izquierdo:** datos del jugador actual en turno + movimientos disponibles básicos.
    - **Costado derecho:** lista vertical de turnos con características básicas (**PG, CA, barra de vida, iniciativa y estado**).
- **Decisión 3 (Tira de iniciativa):** Se mantuvo igual por el momento; se reevaluará durante la Etapa 2 al introducir la lista vertical de turnos a la derecha del mapa.
