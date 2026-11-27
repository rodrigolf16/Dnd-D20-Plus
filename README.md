# Ronda 2.0 — Panel Táctico DM & Guía Móvil (D&D 2024)

Aplicación web estática (ES Modules, cero build) y extensión **Chrome/Edge Manifest V3** para dirigir encuentros de **D&D 2024 (Manual del Jugador 2024)** con **dados físicos en mesa**.

## Novedades clave de la Versión 2.0

### 1. Motor de Reglas Auditado contra el Manual del Jugador 2024
- **Armas ligeras y Maestría `Mellar` (p. 214):** validación de prerrequisito `Ligera`, exclusión mutua 1/turno entre `Mellar` y `Mano secundaria`, y eliminación automática del modificador positivo al daño salvo *Combate con dos armas* o *Experto en ballestas*.
- **1 espacio de conjuro por turno (p. 236):** rastreo automático por turno; los trucos y lanzamientos gratuitos (ej. *Enemigo predilecto*, rasgos innatos) no consumen este límite.
- **Conjuros 2024 corregidos y escalado (*upcasting*):** `Burla dañina` (`2d6`), `Shillelagh` (`1d10` a nv. 5), alcances numéricos en metros y escalado por nivel de espacio.
- **10 Acciones estándar oficiales + Ataque sin armas (pp. 15, 362–376):** incluye `Buscar`, `Estudiar`, `Influir`, `Utilizar` y `Ataque sin armas` (Daño, Agarre y Empujón).
- **Maestrías de armas automatizadas (p. 214):** `Rozar` (daño al fallar), `Molestar` (Ventaja), `Empujar` (mueve token 3 m), `Derribar` (CD CON), `Ralentizar` (−3 m), `Debilitar` y `Hender`.
- **PG Temporales, Salvaciones de Muerte, Concentración y Cansancio 2024:** absorción previa no acumulable, panel de Salvaciones de Muerte a 0 PG, opción **Noquear**, CD de Concentración con tope en **30** y ruptura por incapacitación, y **Cansancio 2024** (`−2 × nivel` d20, `−1,5 m × nivel` vel.).

### 2. Mapa Táctico como Centro de Mando (`index.html`)
- **HUD de turno sobre el mapa:** economía completa en 6 píldoras (`Acción`, `Adicional`, `Movimiento`, `Reacción`, `Espacio 1/turno`, `Objeto gratis`) y cambio rápido de turno.
- **Click-to-Target con verificación de distancias:** selecciona arma/conjuro/sin armas → anillos SVG de alcance normal/largo → clic en el token enemigo → distancia exacta en cuadrícula borde a borde, línea de visión contra paredes, Ventaja/Desventaja automática (rango largo, cuerpo a cuerpo, Derribado, Molestar, aliado ≤1,5 m para Furtivo) y dock flotante no bloqueante para anotar dados físicos.
- **Panel lateral resumido + Ficha completa:** resumen permanente del PJ activo/inspeccionado con controles rápidos de PG/Temp/Estados/Cansancio/Salvaciones de muerte y botón **Ver ficha completa**.

### 3. Modo Móvil Rediseñado (`player.html`)
- Separación clara entre **⚔ ¡ES TU TURNO!** y **⏳ Esperando tu turno** (con cuenta regresiva de iniciativa y Reacción lista en primer plano).
- Selector de enemigos visibles con **distancia en vivo desde el mapa** (sin filtrar jamás PG/CA ni enemigos ocultos).
- Pestaña de **Conjuros interactiva** con botón directo `✧ Lanzar`, alcance y escalado.

## Ejecución y Validación

- Abrir `index.html` mediante un servidor local (ej. `python -m http.server 8080`) o cargar la carpeta como extensión descomprimida en `chrome://extensions`.
- Verificación de estándares Clean Architecture (`≤ 200` líneas por archivo):
  ```bash
  python .agents/skills/clean-architecture/scripts/verify-standards.py
  ```
- Verificación de reglas D&D 2024 y sintaxis (con Node.js):
  ```bash
  node scripts/validate.mjs
  ```
