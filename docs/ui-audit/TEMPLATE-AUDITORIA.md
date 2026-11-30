# Auditoría UI/UX — [Nombre de la Pantalla / Vista]

- **Etapa:** Etapa X
- **Archivos involucrados:** `ruta/archivo.js`, `ruta/estilo.css`
- **Usuario objetivo:** DM en mesa / Jugador TV / Jugador Móvil
- **Objetivo único principal de esta vista:** *(1 sola frase — regla de `impeccable/distill`)*
- **Skills aplicadas:** `impeccable (distill)`, `7viow-ux-review`, `yas-audit`, `web-design-guidelines`

---

## 1. Inventario actual de elementos visibles

| Zona / Bloque | Cantidad de controles | ¿Es indispensable para la acción principal? | Destino propuesto |
| :--- | :---: | :---: | :--- |
| Ej. Barra superior | 7 | No (solo 2 son críticos) | Mantener 2 · Mover 5 a menú/popup |

## 2. Anotaciones y hallazgos (Evidencia + Severidad)

> Clasificación según `yas-audit` y `7viow-ux-review`:
> - **Estado:** `Comprobado` (código/render) · `Hipótesis` · `No verificado`
> - **Severidad:** `Alta` (bloquea/distrae en mesa) · `Media` (fricción) · `Baja` (pulido)

### [ID-01] Título corto del problema
- **Estado:** Comprobado
- **Severidad:** Alta
- **Evidencia:** `archivo.js#L10-L40` / captura visual
- **Flujo afectado:** `entrada → decisión → acción → resultado`
- **Por qué molesta / carga cognitiva:** ...
- **Reparación mínima recomendada:** (separar en ventana / mover a desplegable / eliminar duplicado / convertir en popover)

---

## 3. Propuesta de destilación (Mínima información indispensable)

### Qué se queda SIEMPRE visible (Nivel 0)
- ...

### Qué pasa a desplegable / popover bajo demanda (Nivel 1)
- ...

### Qué se separa a otra pantalla / ventana desacoplable (Nivel 2)
- ...

### Qué se elimina por redundante
- ...

---

## 4. Decisiones del usuario y criterios de aceptación

- [ ] Aprobación del usuario sobre el corte de elementos
- [ ] Reducción medible de controles visibles simultáneamente
- [ ] Todos los archivos modificados ≤ 200 líneas (`verify-standards.py` = 0 errores)
- [ ] Recheck de flujos clave sin regresiones
