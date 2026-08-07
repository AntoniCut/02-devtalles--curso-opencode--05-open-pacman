# SPEC 01 — Cuatro fantasmas con personalidades propias

> **Status:** Implemented
> **Depends on:** —
> **Date:** 2026-08-07
> **Objective:** Sustituir los 2 fantasmas actuales por 4 con comportamiento propio (perseguidor, emboscador, tímido y aleatorio), salida escalonada del pen y sin solaparse entre ellos.

## Scope

**In:**

- 4 fantasmas: `hunter` (perseguidor, ya existe), `ambusher` (apunta a la celda 2 delante de Pacman según `p.dir`), `shy` (huye si Pacman está a <8 celdas, si no vaga aleatorio), `random` (ya existe).
- Salida escalonada del pen: hunter 0s, ambusher 4s, shy 8s, random 12s.
- Los no liberados deambulan aleatoriamente dentro del pen sin poder salir.
- Regla anti-solape: al decidir en una celda alineada, una celda objetivo con otro fantasma dentro cuenta como bloqueada.
- Al perder una vida se reinician posiciones Y temporizadores.

**Out of scope (para futuros specs):**

- Modo asustado (azul) — no hay power pellets en el laberinto.
- Velocidades distintas por fantasma.
- Cambio de comportamiento por nivel.

## Data model

```js
// maze.js
const GHOST_STARTS = [
  { x: 13, y: 13, kind: 'hunter',   releaseDelay: 0 },
  { x: 14, y: 13, kind: 'ambusher', releaseDelay: 240 },
  { x: 13, y: 14, kind: 'shy',      releaseDelay: 480 },
  { x: 14, y: 14, kind: 'random',   releaseDelay: 720 },
];
const PEN = { xMin: 13, xMax: 14, yMin: 13, yMax: 15 };
```

- `releaseDelay` en frames a 60fps (240 = 4s), coherente con las velocidades actuales en celdas/frame.
- Estado por fantasma en `createGame()`: `released: false`, `releaseFrame: g.releaseDelay`.
- `game.frame` (contador que incrementa `update()` por llamada): cuando `game.frame >= g.releaseFrame`, `g.released = true`.
- `render.js` no cambia: `GHOST_COLORS` ya tiene los 4 colores (rojo, cian, rosa, naranja).

## Implementation plan

1. **`maze.js`**: 4 entradas en `GHOST_STARTS` con `releaseDelay` y constante `PEN`. El juego sigue funcional: los 2 kinds nuevos caen en la rama aleatoria de `decideGhost()` y se dibujan con los colores existentes.
2. **`game.js` — temporización y pen**: `frame` en el game, bandera `released`, liberación en `update()`; para no liberados, `decideGhost()` restringe las opciones al interior del pen (`isPenCell`); `resetPositions()` reinicia `game.frame` a 0 y `released` a false. Verificación: 4 fantasmas deambulan en el pen y salen escalonados (con comportamiento aleatorio por ahora).
3. **`game.js` — personalidades y anti-solape**: filtro de ocupación (centro de otro fantasma a <0.5 de la celda objetivo) y ramas `ambusher` (objetivo = celda de Pacman redondeada + 2 × `p.dir`) y `shy` (si distancia Manhattan <8 elige la dirección que maximiza distancia, si no aleatoria). Degradación: si todas las opciones están ocupadas, se ignora la ocupación en esa decisión para evitar bloqueos.

## Acceptance criteria

- [ ] Aparecen 4 fantasmas con los colores rojo, cian, rosa y naranja, sin errores de consola.
- [ ] El hunter se dirige a Pacman en cada cruce; el ambusher corta camino hacia la celda 2 delante de Pacman; el shy huye si Pacman está a <8 celdas; el random gira aleatorio.
- [ ] Salen del pen en orden hunter (inmediato), ambusher (~4s), shy (~8s), random (~12s).
- [ ] Los fantasmas sin liberar deambulan dentro del pen y nunca salen por la puerta ni por el túnel de la fila 14.
- [ ] Tras 30s de juego con 4 fantasmas, ninguno queda atascado permanentemente y no hay solapes persistentes.
- [ ] Al perder una vida, los 4 vuelven al pen y vuelven a salir escalonados desde cero.

## Decisions

- **Yes:** las 4 personalidades clásicas; el `hunter` actual ya cumple "perseguir agresivamente" (greedy por distancia Manhattan) sin BFS.
- **Yes:** salida escalonada 0/4/8/12s en frames a 60fps (misma convención que `GHOST_SPEED`).
- **Yes:** los no liberados deambulan en el pen en vez de quedarse inmóviles; requiere `isPenCell` porque la fila 14 es túnel abierto y escaparían por el lateral.
- **Yes:** anti-solape evaluado solo al decidir en celdas alineadas, con degradación a "ignorar ocupación" si todo está ocupado.
- **No:** colisión dura entre fantasmas frame a frame (pueden cruzarse a mitad de corredor en direcciones opuestas: mismo `GHOST_SPEED` hace que el cruce sea momentáneo y se resuelva solo).
- **No:** ambusher a 4 celdas (estilo Pinky); con los giros frecuentes de Pacman, 2 celdas es el punto que realmente visita.
- **No:** umbral de huida del shy en 12 celdas (sería cobarde casi todo el mapa de 28 de ancho).

## Risks

| Riesgo | Mitigación |
| ------ | ---------- |
| rAF a 120Hz acelera los retardos a la mitad | Misma convención de frames que las velocidades existentes; no se toca en esta spec |
| Solape breve al cruzarse a mitad de corredor | Mismo speed entre fantasmas; cruce se resuelve solo, sin solape persistente |
| Pen con 4 fantasmas: celdas ocupadas al liberarse | Degradación a ignorar ocupación evita bloqueo permanente |

## What is **not** in this spec

- Modo asustado / power pellets.
- Velocidades o tamaños de pen distintos por fantasma.
- Liberación por puntuación o distancia al pen (clásica de Arcade).

Cada uno, si llega, va en su propia spec.
