# SPEC 03 — Power pellets y modo asustado

> **Status:** Implemented
> **Depends on:** SPEC 01, SPEC 02
> **Date:** 2026-08-07
> **Objective:** Colocar 4 power pellets en las esquinas del laberinto que, al comerlos, ponen a los fantasmas liberados en modo asustado 8 segundos, con fantasmas comestibles y fase de ojos.

## Scope

**In:**

- 4 power pellets en las esquinas exactas: (1,1), (26,1), (1,29), (26,29).
- Modo asustado (fantasmas azules) de 8s (480 frames) con parpadeo en los últimos 2s (120 frames), solo para fantasmas liberados.
- Fantasma asustado comido: 200 pts con duplicación (200/400/800/1600), pasa a modo ojos, vuelve rápido al pen y re-sale por la puerta.
- Ralentización en modo asustado (0.05) y ojos rápidos (0.2), ambas alineando en celdas (20 y 5 frames).
- Puntuación flotante al comer un fantasma.
- El modo se cancela al perder una vida.

**Out of scope (para futuros specs):**

- Cambio de comportamiento por nivel.
- Efectos sonoros.
- Pellets que reaparecen.

## Data model

```js
// maze.js — MAZE_STR filas 1 y 29: los '.' de las esquinas pasan a 'o'
function parseTile( ch ) {
  if ( ch === '#' ) return 1;
  if ( ch === '.' ) return 2;
  if ( ch === '-' ) return 3;
  if ( ch === 'o' ) return 4; // power pellet
  return 0;
}

// game.js — estado por fantasma
{
  mode: 'normal', // 'normal' | 'frightened' | 'eyes'
}
// estado de partida
{
  frightenedFrames: 0, // frames restantes de modo asustado (480 max)
  ghostScore: 200,     // puntuacion del proximo fantasma comido (se duplica)
  popups: [],          // { x, y, text, frames } puntuacion flotante
}
```

- El tile 4 cuenta como dot para `dotsRemaining` (se gana comiéndolos todos).
- `resetPositions()` pone `frightenedFrames = 0`, `ghostScore = 200`, `mode = 'normal'` en todos y limpia `popups`.

## Implementation plan

1. **`maze.js`**: cambiar las 4 esquinas de `MAZE_STR` a `'o'` y añadir `parseTile('o') → 4`. El juego sigue funcional: los pellets se ven como tiles desconocidos hasta que el render los pinte (o nada), los 4 fantasmas salen como antes.
2. **`game.js` — comer el pellet**: en `movePacman`, si `grid[p.y][p.x] === 4`: `score += 50`, `frightenedFrames = 480`, `ghostScore = 200`; cuenta en `dotsRemaining`. Los fantasmas liberados pasan a `mode = 'frightened'` (solo los `released`); los del pen no cambian.
3. **`game.js` — comportamiento asustado/ojos**: en `decideGhost()`, si `mode === 'frightened'` → `pickDir(..., true)` (huye de Pacman); si `mode === 'eyes'` → `pickDir(..., false)` hacia su spawn; en `moveGhost()` velocidad según `mode` (0.05/0.2/0.1). En `update()`: `frightenedFrames--`; al llegar a 0, `mode = 'normal'` en todos; si 0 < frightenedFrames <= 120, los fantasmas asustados parpadean (se expone `frightenedFrames` para el render). Al colisionar con un fantasma asustado: `score += game.ghostScore`, `ghostScore *= 2`, `g.mode = 'eyes'`, se añade popup; el fantasma en `eyes` no colisiona con Pacman. Al entrar en una celda del pen con `mode === 'eyes'`: `mode = 'normal'` y queda liberado (la rama de salida de SPEC 02 lo re-saca).
4. **`render.js`**: `drawDots` dibuja el tile 4 como círculo grande (radio ~7) parpadeando con `frame`; `drawGhost` pinta azul (`#2121ff`) con cara en modo frightened (alternando blanco/azul si parpadea) y solo ojos sin cuerpo en modo eyes; los `popups` se dibujan con su texto sobre la celda.

## Acceptance criteria

- [ ] Aparecen 4 power pellets visibles (más grandes que los dots) en las 4 esquinas.
- [ ] Comer un pellet suma exactamente 50 pts y se consume de la cuadrícula.
- [ ] Al comerlo, los 4 fantasmas liberados se vuelven azules y huyen de Pacman; los no-liberados del pen no cambian.
- [ ] El modo asustado dura 480 frames y los fantasmas parpadean en los últimos 120.
- [ ] Comer un fantasma asustado suma 200/400/800/1600 (se duplica) y muestra el texto flotante.
- [ ] El fantasma comido pasa a ojos, vuelve al pen sin colisionar, y re-sale por la puerta con su color.
- [ ] Los fantasmas asustados se mueven a 0.05 y los ojos a 0.2, sin romper la alineación.
- [ ] Al perder una vida el modo asustado se cancela (fantasmas normales, sin azul).
- [ ] Sin errores de consola; ganar sigue funcionando (los pellets cuentan como dots).

## Decisions

- **Yes:** pellets en las esquinas exactas — el usuario lo pidió así (el arcade los separa, pero aquí la consigna fue literal).
- **Yes:** 8s con parpadeo los últimos 2s — duración elegida por el usuario (más largo que el clásico de 6s).
- **Yes:** puntuación clásica 50 + duplicación 200→400→800→1600.
- **Yes:** solo los liberados se asustan — el usuario lo decidió así; los del pen siguen deambulando.
- **Yes:** ojos reusan la rama de salida de SPEC 02 al reaparecer en el pen.
- **No:** ralentización mayor (el clásico usa ~50% — aquí 0.05 es exactamente la mitad y conserva la alineación).
- **No:** pellets reapareciendo ni sonido — fuera de alcance.

## Risks

| Riesgo | Mitigación |
| ------ | ---------- |
| Ojos y asustados compitiendo por la puerta del pen | Anti-solape con degradación de SPEC 01: sin bloqueo permanente |
| Velocidad 0.05 desalineada | 0.05 = 1/20 y 0.2 = 1/5 de celda/frame: alinean cada 20/5 frames |
| Fantasma comido justo al expirar el modo | La colisión solo se evalúa mientras `frightenedFrames > 0`; al expirar recupera la normalidad en la misma update |

## What is **not** in this spec

- Cambio de comportamiento por nivel.
- Sonido.
- Reaparición de pellets.

Cada uno, si llega, va en su propia spec.
