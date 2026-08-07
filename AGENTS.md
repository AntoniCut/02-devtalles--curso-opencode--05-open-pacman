# AGENTS.md

Pac-Man clon en Vanilla JS (Canvas API) — sin dependencias, sin build, sin tests. Proyecto didáctico de "Spec Driven Development".

## Run / Verify
- No hay `package.json`, lint, tests ni build. No inventes comandos de instalación.
- Para probar: abre `src/index.html` en un navegador (o sirve con `python3 -m http.server`).
- La verificación es manual: el juego se gana comiendo todos los dots, se pierde al quedarse sin vidas.

## Especificación
- `prompts.txt` (gitignored) es la spec. Actualmente **incompleta**: pide 4 fantasmas con IA distinta (uno que persiga agresivamente), pero solo existen 2 (`hunter`, `random`).
- `README.md` declara el enfoque Spec Driven Development.

## Arquitectura (globs via `window.*`, sin ES modules)
Los scripts se cargan en orden en `src/index.html:30-33` y se comunican como globales. No los conviertas a `import`/`export` sin tocar el HTML:
- `maze.js` — datos: matriz 28x31 (1=muro, 2=dot, 3=puerta, 0=vacío), constantes `MAZE`, `TUNNEL_ROW`, `PACMAN_START`, `GHOST_STARTS`.
- `game.js` — lógica pura: `createGame()`, `update()`, `movePacman()`, `moveGhost()`, `decideGhost()`.
- `render.js` — dibujo canvas: `draw()`.
- `main.js` — game loop (`requestAnimationFrame`), teclado, overlays.

## Gotchas
- `MAZE` es inmutable por convención: `createGame()` copia la matriz (grid) y come dots sobre la copia. Nunca mutar `MAZE`.
- La puerta (`3`) bloquea a pacman pero NO a los fantasmas.
- Añadir un fantasma requiere 3 sitios: entrada con `kind` en `GHOST_STARTS` (maze.js), rama de comportamiento en `decideGhost()` (game.js), color en `GHOST_COLORS` (render.js).
- Movimiento alineado a celdas: `aligned()` encaja en centros de celda y los giros solo se aplican ahí. Las velocidades (pacman 1/8, ghost 1/10 de celda/frame) están elegidas para alinear cada N frames — no las cambies a valores arbitrarios o el giro/reversa se romperá.
- Los fantasmas empiezan dentro de la pen (fila 14); el túnel (fila 14) hace wrap lateral.
- Estilo de código del repo: paréntesis con espacios `( x )`, arrow functions, punto y coma — mantener consistente. Un solo commit inicial.
