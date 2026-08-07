# SPEC 04 — Convenciones de código: skills globales de comentarios y JavaScript

> **Status:** Implemented
> **Depends on:** SPEC 01, SPEC 02, SPEC 03
> **Date:** 2026-08-07
> **Objective:** Aplicar a los 4 archivos JS del proyecto las skills globales de comentarios y JavaScript (banner de archivo, JSDoc con types/ y jsconfig, nombres descriptivos y corrección de `innerHTML`), sin cambiar la lógica del juego ni el estilo `( x )` del repo.

## Scope

**In:**

- Banner `skill-format-comment-code` al inicio de `src/js/maze.js`, `game.js`, `render.js` y `main.js` (`index.html` ya lo cumple; solo se verifica).
- JSDoc completo: `types/types.d.js` con `@typedef` del dominio, `types/global.d.ts` con las declaraciones de los globals `window.*` (la arquitectura del repo los exige para que `tsc` no marque error), `jsconfig.json` en la raíz (include adaptado a `src/js` y `types`), `/// <reference>` en los 4 archivos, y bloque de 5 guiones + `@param`/`@return` en cada una de las 29 funciones.
- Comentario descriptivo (o `@type` cuando no se infiere) en **todas** las variables, y renombrado descriptivo: sin identificadores de 1 carácter salvo las coordenadas `x`/`y`.
- Reglas de `skill-javascript`: sustituir el `innerHTML` de `showOverlay()` (main.js) por `createElement`/`textContent`; confirmar ausencia de `var`, `alert`/`confirm`/`prompt`.
- Conversión de `function` clásicas a `const ... = ( ... ) => { ... }`, manteniendo paréntesis con espacios, punto y coma y el orden de definición actual.
- Actualizar `AGENTS.md` con la sección de convenciones aplicadas.

**Out of scope (para futuros specs):**

- Cambios de lógica o jugabilidad (golpes de gameplay).
- Convertir a ES modules: se mantienen los globals vía `window.*`.
- CSS, sonidos, niveles.

## Data model

```js
// types/types.d.js — nuevos tipos de dominio (no muta runtime)
/** @typedef { { x: number, y: number } } Pos */
/** @typedef { 'left' | 'right' | 'up' | 'down' } Dir */
/** @typedef { 0 | 1 | 2 | 3 | 4 } Tile */
/** @typedef { 'start' | 'playing' | 'won' | 'lost' } GameState */
/** @typedef { 'normal' | 'frightened' | 'eyes' } GhostMode */
/** @typedef { 'hunter' | 'ambusher' | 'shy' | 'random' } GhostKind */
/** @typedef { { x: number, y: number, dir: Dir, nextDir: Dir | null, speed: number } } Pacman */
/** @typedef { { x: number, y: number, dir: Dir, speed: number, kind: GhostKind, released: boolean, releaseFrame: number, mode: GhostMode } } Ghost */
/** @typedef { { x: number, y: number, text: string, frames: number } } Popup */
/** @typedef { { state: GameState, score: number, lives: number, frame: number, frightenedFrames: number, ghostScore: number, popups: Popup[], dotsRemaining: number, grid: number[][], pacman: Pacman, ghosts: Ghost[] } } Game */
```

- `jsconfig.json` en la raíz: copia del de `skill-javascript` con `"include": ["src/js/**/*.js", "types/**/*.d.js", "types/**/*.d.ts"]` (adaptado de `assets/js`), `checkJs: true`, `strict: false`.
- `types/global.d.ts`: interfaz `Window` que declara `MAZE`, `TUNNEL_ROW`, `PACMAN_START`, `GHOST_STARTS`, `PEN`, `PEN_DOOR`, `DIRS`, `OPPOSITE`, `createGame`, `update` y `draw` (referencia `./types.d.js` para reusar `Game`).
- Renombrados representativos (regla: sin 1 carácter salvo `x`/`y`): `v` → `cellValue` (isWall) / `tile` (conteo de dots), `d` → `directionDelta` (canMove), `tx`/`ty` → `targetX`/`targetY`, `a` → `pos` (wrapTunnel), `p` → `pacman`, `g` → `ghost`, `ch` → `tileChar` (parseTile), `cls` → `className`, `e` → `event`.
- La firma dentro del bloque JSDoc usa el estilo del repo: `` `isWall( grid, x, y, actor )` `` (con espacios), para no romper la convención `( x )`.

## Implementation plan

1. **`types/types.d.js` + `jsconfig.json` + `types/global.d.ts`** en la raíz. Sin impacto en runtime; el juego sigue funcionando igual.
2. **`maze.js`**: banner, `/// <reference>` (ruta `../../types/types.d.js`), `tileChar` en `parseTile`, comentarios descriptivos en constantes (`MAZE`, `TUNNEL_ROW`, `PACMAN_START`, `GHOST_STARTS`, `PEN`, `PEN_DOOR`) y bloque JSDoc en `parseTile`. Verificación: `npx -p typescript tsc --noEmit -p jsconfig.json` sin errores en `maze.js`.
3. **`game.js`**: banner, reference, arrow const en las 16 funciones (`createGame`, `aligned`, `isWall`, `canMove`, `wrapTunnel`, `movePacman`, `isPenCell`, `occupied`, `pickDir`, `decideGhost`, `ghostSpeed`, `setGhostMode`, `moveGhost`, `resetPositions`, `collides`, `update`) manteniendo el orden, renombrado descriptivo y `@type`/comentario en todas las variables. Verificación: consola sin errores, juego jugable.
4. **`render.js`**: mismo tratamiento en `cellCenter`, `drawWalls`, `drawDoor`, `drawDots`, `drawPacman`, `drawPopups`, `drawGhost`, `drawHUD`, `draw` y constantes de color. Verificación visual: todo se dibuja igual.
5. **`main.js`**: banner, arrow (`showOverlay`, `startGame`, `loop`), `className`, `event`, y `showOverlay` reusando el `<h1>` y `<button>` que ya existen en el HTML de `index.html` (cambiar `innerHTML` por `textContent` + `classList`; se añade `id="overlay-title"` al h1). Verificación: Start/Reiniciar funcionan.
6. **`AGENTS.md`**: nueva sección "Convenciones" (banner obligatorio, JSDoc + `types/` + `jsconfig`, arrow + `( x )`, nombres descriptivos).

## Acceptance criteria

- [ ] Los 4 `.js` empiezan con el banner según `skill-format-comment-code` (apertura `/*`, 3 líneas con 4 espacios, misma longitud, ruta correcta, cierre `*/` sin indentación).
- [ ] Existen `types/types.d.js` (con los `@typedef` del dominio), `types/global.d.ts` (con los globals `window.*`) y `jsconfig.json` con include `src/js` y `types`.
- [ ] Los 4 `.js` referencian los tipos con `/// <reference path="../../types/types.d.js" />` (ruta relativa desde `src/js/`).
- [ ] Las 29 funciones (1 maze + 16 game + 9 render + 3 main) tienen bloque JSDoc con `-----` en la línea de firma, `@param` por parámetro y `@return` (`void` si no retorna).
- [ ] Ninguna variable carece de comentario descriptivo o `@type`.
- [ ] No quedan identificadores de 1 carácter salvo `x`/`y` de coordenadas.
- [ ] `showOverlay()` no usa `innerHTML`; no hay `var`, `alert`, `confirm` ni `prompt` en `src/`.
- [ ] No queda ninguna `function` clásica (todas son `const` arrow) y el estilo `( x )` con espacios y punto y coma se mantiene.
- [ ] El juego se comporta igual: se gana comiendo todos los dots, se pierde sin vidas, pellets y fantasmas intactos, sin errores de consola.
- [ ] `AGENTS.md` documenta las convenciones aplicadas.

## Decisions

- **Yes:** aplicar las skills completas (banner + JSDoc + renombrado + reglas de código) — lo pidió el usuario.
- **Yes:** arrow functions manteniendo `( x )` y punto y coma — alinea `skill-javascript` con el estilo declarado en AGENTS.md, sin estridencias visuales.
- **Yes:** tipos en `types/types.d.js` + `jsconfig.json` en la raíz con include adaptado a este repo (`src/js/**/*.js` en vez del `assets/js` del ejemplo de la skill).
- **Yes:** `showOverlay` reusa los nodos del HTML con `textContent`/`classList` — elimina `innerHTML` con el mínimo cambio estructural.
- **Yes:** `types/global.d.ts` para los globals `window.*` — la arquitectura del repo (globals vía `window`) los exige para que `tsc` no marque error en los exports; es el caso previsto por la skill ("APIs no presentes en la lib del editor"). Se decidió durante la implementación al verificar tipado.
- **No:** ES modules — los globals `window.*` son parte de la arquitectura (AGENTS.md).

## Risks

| Riesgo | Mitigación |
| ------ | ---------- |
| Arrow const pierde hoisting | Mantener el orden de definición actual; todas las llamadas ocurren en runtime (game loop/eventos), nunca durante la evaluación del archivo |
| Renombrado masivo rompe referencias | Pasos por archivo con verificación manual (consola + jugabilidad) tras cada uno |
| `checkJs` del editor marca ruido | Config idéntica a la skill (`strict: false`); `jsconfig.json` no afecta al runtime |
| Banner con longitudes desiguales | Checklist de `skill-format-comment-code` como parte de la aceptación |

## What is **not** in this spec

- Cambios de lógica o jugabilidad.
- ES modules / build / dependencias.
- CSS, sonidos, niveles.

Cada uno, si llega, va en su propia spec.
