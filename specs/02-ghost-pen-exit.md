# SPEC 02 — Salida de la pen

> **Status:** Implemented
> **Depends on:** SPEC 01
> **Date:** 2026-08-07
> **Objective:** Hacer que los fantasmas liberados salgan de la pen por la puerta en lugar de quedar atrapados dando vueltas dentro.

## Scope

**In:**

- Comportamiento de salida: un fantasma liberado que sigue dentro de la pen se dirige a la puerta (fila 12, cols 13-14) en cada cruce alineado; su personalidad solo se activa al salir del pen.
- Corrección de `PEN` (maze.js): el interior real del pen es cols 11-16 × filas 13-15 (6×3), no 2×3; los no-liberados deambulan por todo el pen.

**Out of scope (para futuros specs):**

- Velocidades distintas por fantasma.
- Salida por puntuación/distancia al pen (clásica de Arcade).
- Rediseño del pen o de las posiciones de spawn.

## Data model

```js
// maze.js
const PEN = { xMin: 11, xMax: 16, yMin: 13, yMax: 15 };
// Celdas de la puerta (fila 12): la unica salida transitable para fantasmas.
const PEN_DOOR = [ { x: 13, y: 12 }, { x: 14, y: 12 } ];
```

- `GHOST_STARTS` no cambia (spawns 13/14 × 13/14 quedan dentro del pen corregido).
- Estado por fantasma: no se añade bandera nueva; "dentro del pen" se evalúa con la celda alineada `(Math.round(x), Math.round(y))` dentro de `PEN`.

## Implementation plan

1. **`maze.js`**: `PEN` pasa a 6×3 (cols 11-16) y se añade `PEN_DOOR`. El juego sigue funcional: los no-liberados deambulan por todo el pen interior.
2. **`game.js` — rama de salida en `decideGhost()`**: si `g.released` y la celda alineada está dentro de `PEN`, el objetivo es la celda de `PEN_DOOR` más cercana (Manhattan) y se elige con `pickDir(..., false)`, ignorando la personalidad. Al llegar a la fila 12 (fuera de `PEN`) se aplica la rama por `kind` normal. El anti-solape y su degradación se aplican igual.
3. **`game.js` — `isPenCell`**: usa el `PEN` corregido (sin cambio de lógica; solo cambia la constante). Verificación: simulación de 1800 frames — los 4 salen de la pen en orden escalonado y ninguno queda atrapado.

## Acceptance criteria

- [ ] Tras 1800 frames (~30s), los 4 fantasmas están fuera del pen (ninguno con celda alineada dentro de `PEN`).
- [ ] Salen por la puerta (fila 12) y no por el túnel de la fila 14.
- [ ] El hunter sale en los primeros frames; ambusher, shy y random salen en orden escalonado (0/240/480/720) sin saltarse el pen.
- [ ] Los fantasmas sin liberar deambulan por las 6 columnas del pen (11-16) y nunca salen por la puerta ni por el túnel.
- [ ] Un fantasma liberado que no está en el pen persigue/embosca/huye/va aleatorio según su `kind` (sin cambio de comportamiento).
- [ ] Al perder una vida, los 4 vuelven al pen y vuelven a salir escalonados.
- [ ] Sin errores de consola.

## Decisions

- **Yes:** comportamiento de salida con override de la personalidad mientras el fantasma esté dentro del pen. Es la mecánica clásica y resuelve la causa raíz (las personalidades apuntan a Pacman, abajo del pen, y nunca eligen subir por la puerta).
- **Yes:** corregir `PEN` a 6×3. El deambuleo anterior en 2×3 no era el bug, pero era un área incoherente con el pen visible y dificultaba la salida.
- **No:** teletransporte del fantasma a la puerta al liberarse. Evita el atasco pero rompe la sensación de "el fantasma camina fuera".
- **No:** spawn directo en el mapa. Se aparta de la geometría clásica y de la salida escalonada de SPEC 01.

## Risks

| Riesgo | Mitigación |
| ------ | ---------- |
| 4 fantasmas compitiendo por una puerta de 2 celdas | Anti-solape existente + degradación a ignorar ocupación: no hay bloqueo permanente |
| Escape lateral por la fila 14 (túnel) desde el pen | Las celdas cols 10 y 17 de la fila 14 son muros: desde el pen no se alcanza el túnel abierto |

## What is **not** in this spec

- Velocidades distintas por fantasma.
- Liberación por puntuación o distancia al pen.
- Rediseño de spawns o del pen.

Cada uno, si llega, va en su propia spec.
