/*
    *  ------------------------------------------  *
    *  -----  render.js  --  /src/js/render.js  -----  *
    *  ------------------------------------------  *
*/
// Dibujo arcade sobre canvas. Usa game.grid (no MAZE) para reflejar dots comidos.
// Depende de DIRS (global de game.js).

/// <reference path="../../types/types.d.js" />

/** - Tamano en pixeles de una celda del laberinto */
const TILE = 20;
/** - Color del trazo de las paredes */
const WALL_COLOR = '#2121ff';
/** - Color de la puerta del pen */
const DOOR_COLOR = '#ffb8ff';
/** - Color de los dots y power pellets */
const DOT_COLOR = '#ffb897';

/**
 * ----------------------------------
 * -----  `cellCenter( x, y )`  -----
 * ----------------------------------
 * - Devuelve el centro en pixeles de la celda (x,y) del laberinto.
 * @param {number} x - Columna de la celda.
 * @param {number} y - Fila de la celda.
 * @return {{ cx: number, cy: number }} - Centro de la celda en pixeles.
 */
const cellCenter = (x, y) => {
    return { cx: x * TILE + TILE / 2, cy: y * TILE + TILE / 2 };
};

/**
 * --------------------------------------
 * -----  `drawWalls( ctx, grid )`  -----
 * --------------------------------------
 * - Paredes estilo arcade: lineas finas redondeadas que conectan los centros
 *   de celdas-pared adyacentes. Produce el trazado continuo del original.
 * @param {CanvasRenderingContext2D} ctx - Contexto de dibujo del canvas.
 * @param {number[][]} grid - Matriz del laberinto de la partida.
 * @return {void}
 */
const drawWalls = (ctx, grid) => {
    const rows = grid.length;
    const cols = grid[0].length;
    ctx.strokeStyle = WALL_COLOR;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            if (grid[y][x] !== 1) continue;
            const { cx, cy } = cellCenter(x, y);
            // Conectar solo hacia derecha y abajo evita trazos duplicados.
            if (x + 1 < cols && grid[y][x + 1] === 1) {
                ctx.moveTo(cx, cy);
                ctx.lineTo(cx + TILE, cy);
            }
            if (y + 1 < rows && grid[y + 1][x] === 1) {
                ctx.moveTo(cx, cy);
                ctx.lineTo(cx, cy + TILE);
            }
            // Celda-pared aislada (sin vecino): punto corto para que se vea.
            const isLone =
                (x + 1 >= cols || grid[y][x + 1] !== 1) &&
                (x - 1 < 0 || grid[y][x - 1] !== 1) &&
                (y + 1 >= rows || grid[y + 1][x] !== 1) &&
                (y - 1 < 0 || grid[y - 1][x] !== 1);
            if (isLone) {
                ctx.moveTo(cx - 3, cy);
                ctx.lineTo(cx + 3, cy);
            }
        }
    }
    ctx.stroke();
};

/**
 * -------------------------------------
 * -----  `drawDoor( ctx, grid )`  -----
 * -------------------------------------
 * - Dibuja la puerta del pen (celdas 3) como lineas horizontales rosas.
 * @param {CanvasRenderingContext2D} ctx - Contexto de dibujo del canvas.
 * @param {number[][]} grid - Matriz del laberinto de la partida.
 * @return {void}
 */
const drawDoor = (ctx, grid) => {
    const rows = grid.length;
    const cols = grid[0].length;
    ctx.strokeStyle = DOOR_COLOR;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            if (grid[y][x] !== 3) continue;
            const px = x * TILE;
            const py = y * TILE + TILE / 2;
            ctx.moveTo(px, py);
            ctx.lineTo(px + TILE, py);
        }
    }
    ctx.stroke();
};

/**
 * --------------------------------------------
 * -----  `drawDots( ctx, grid, frame )`  -----
 * --------------------------------------------
 * - Dibuja los dots (celdas 2) y los power pellets (celdas 4) del laberinto.
 *   Los power pellets son grandes y parpadean con el frame.
 * @param {CanvasRenderingContext2D} ctx - Contexto de dibujo del canvas.
 * @param {number[][]} grid - Matriz del laberinto de la partida.
 * @param {number} frame - Frame global (para el parpadeo).
 * @return {void}
 */
const drawDots = (ctx, grid, frame) => {
    ctx.fillStyle = DOT_COLOR;
    for (let y = 0; y < grid.length; y++) {
        for (let x = 0; x < grid[0].length; x++) {
            if (grid[y][x] === 2) {
                const { cx, cy } = cellCenter(x, y);
                ctx.beginPath();
                ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
                ctx.fill();
            } else if (grid[y][x] === 4) {
                // Power pellet: grande y parpadeante.
                if (Math.floor(frame / 8) % 2 === 0) continue;
                const { cx, cy } = cellCenter(x, y);
                ctx.beginPath();
                ctx.arc(cx, cy, 7, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }
};

/**
 * ------------------------------------------------
 * -----  `drawPacman( ctx, pacman, frame )`  -----
 * ------------------------------------------------
 * - Dibuja a Pacman como circulo amarillo con boca animada segun direccion.
 * @param {CanvasRenderingContext2D} ctx - Contexto de dibujo del canvas.
 * @param {Pacman} pacman - Estado de Pacman (posicion y direccion).
 * @param {number} frame - Frame global (para animar la boca).
 * @return {void}
 */
const drawPacman = (ctx, pacman, frame) => {
    const { cx, cy } = cellCenter(pacman.x, pacman.y);
    let rotation = 0;
    if (pacman.dir === 'right') rotation = 0;
    else if (pacman.dir === 'down') rotation = Math.PI / 2;
    else if (pacman.dir === 'left') rotation = Math.PI;
    else if (pacman.dir === 'up') rotation = -Math.PI / 2;

    // Boca animada: abre/cierra con el frame.
    const mouthOpen = (Math.sin(frame * 0.3) * 0.5 + 0.5) * 0.28 + 0.02;

    ctx.fillStyle = '#ffff00';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, TILE / 2 - 1, rotation + mouthOpen * Math.PI, rotation - mouthOpen * Math.PI);
    ctx.closePath();
    ctx.fill();
};

/** - Colores de los 4 fantasmas por indice (hunter, ambusher, shy, random) */
const GHOST_COLORS = ['#ff0000', '#00ffff', '#ffb8ff', '#ffb852'];
/** - Color de los fantasmas en modo asustado */
const FRIGHTENED_COLOR = '#2121ff';
/** - Frames finales del modo asustado en que los fantasmas parpadean */
const GHOST_BLINK_FRAMES = 120;

/**
 * ---------------------------------------
 * -----  `drawPopups( ctx, game )`  -----
 * ---------------------------------------
 * - Dibuja las puntuaciones flotantes de fantasmas comidos.
 * @param {CanvasRenderingContext2D} ctx - Contexto de dibujo del canvas.
 * @param {Game} game - Estado de la partida.
 * @return {void}
 */
const drawPopups = (ctx, game) => {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const popup of game.popups) {
        const { cx, cy } = cellCenter(popup.x, popup.y);
        ctx.fillText(popup.text, cx, cy - 10);
    }
};

/**
 * ----------------------------------------------------
 * -----  `drawGhost( ctx, ghost, color, game )`  -----
 * ----------------------------------------------------
 * - Dibuja un fantasma: cuerpo con falda ondulada, ojos segun direccion,
 *   cara de asustado (con parpadeo) o solo ojos si vuelve al pen.
 * @param {CanvasRenderingContext2D} ctx - Contexto de dibujo del canvas.
 * @param {Ghost} ghost - Estado del fantasma.
 * @param {string} color - Color base del fantasma (por kind).
 * @param {Game} game - Estado de la partida (modo asustado y frame).
 * @return {void}
 */
const drawGhost = (ctx, ghost, color, game) => {
    const { cx, cy } = cellCenter(ghost.x, ghost.y);
    const radius = TILE / 2 - 1;
    const top = cy - radius;
    const bottom = cy + radius;
    const left = cx - radius;
    const right = cx + radius;

    // Ojos (vuelve al pen): solo las pupilas blancas, sin cuerpo.
    if (ghost.mode === 'eyes') {
        for (const offset of [-4, 4]) {
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(cx + offset, cy - 1, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0000bb';
            ctx.beginPath();
            ctx.arc(cx + offset, cy - 1, 1.5, 0, Math.PI * 2);
            ctx.fill();
        }
        return;
    }

    let fill = color;
    let face = 'normal';
    if (ghost.mode === 'frightened') {
        // Parpadeo en los ultimos 2s: alterna azul y blanco.
        if (game.frightenedFrames <= GHOST_BLINK_FRAMES && Math.floor(game.frame / 10) % 2 === 0) {
            fill = '#fff';
        } else {
            fill = FRIGHTENED_COLOR;
        }
        face = 'frightened';
    }

    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(cx, cy - 1, radius, Math.PI, 0, false); // cabeza
    ctx.lineTo(right, bottom);
    // falda ondulada (3 picos)
    ctx.lineTo(right - radius * 0.66, bottom - 4);
    ctx.lineTo(cx, bottom);
    ctx.lineTo(left + radius * 0.66, bottom - 4);
    ctx.lineTo(left, bottom);
    ctx.closePath();
    ctx.fill();

    if (face === 'frightened') {
        // Cara asustada: ojos bizcos y boca pequena.
        const eyeColor = fill === '#fff' ? '#ff0000' : '#fff';
        for (const offset of [-4, 4]) {
            ctx.fillStyle = eyeColor;
            ctx.beginPath();
            ctx.arc(cx + offset, cy - 2, 2.5, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.strokeStyle = eyeColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - 3, bottom - 5);
        ctx.lineTo(cx, bottom - 2);
        ctx.lineTo(cx + 3, bottom - 5);
        ctx.stroke();
        return;
    }

    // Ojos mirando segun direccion.
    const direction = DIRS[ghost.dir] || { x: 0, y: 0 };
    const eyeOffsetX = direction.x * 1.6;
    const eyeOffsetY = direction.y * 1.6;
    for (const offset of [-3.5, 3.5]) {
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(cx + offset, cy - 1, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0000bb';
        ctx.beginPath();
        ctx.arc(cx + offset + eyeOffsetX, cy - 1 + eyeOffsetY, 1.5, 0, Math.PI * 2);
        ctx.fill();
    }
};

/**
 * ------------------------------------------
 * -----  `drawHUD( ctx, game, cols )`  -----
 * ------------------------------------------
 * - Dibuja la puntuacion y las vidas en la parte superior del canvas.
 * @param {CanvasRenderingContext2D} ctx - Contexto de dibujo del canvas.
 * @param {Game} game - Estado de la partida.
 * @param {number} cols - Columnas del laberinto (para alinear a la derecha).
 * @return {void}
 */
const drawHUD = (ctx, game, cols) => {
    ctx.fillStyle = '#fff';
    ctx.font = '14px "Courier New", monospace';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText('SCORE ' + game.score, 8, 4);
    ctx.textAlign = 'right';
    ctx.fillText('VIDAS ' + game.lives, cols * TILE - 8, 4);
};

/**
 * ----------------------------------------
 * -----  `draw( ctx, game, frame )`  -----
 * ----------------------------------------
 * - Pinta un frame completo: fondo, paredes, puerta, dots, Pacman,
 *   fantasmas, popups y HUD.
 * @param {CanvasRenderingContext2D} ctx - Contexto de dibujo del canvas.
 * @param {Game} game - Estado de la partida.
 * @param {number} frame - Frame global.
 * @return {void}
 */
const draw = (ctx, game, frame) => {
    const grid = game.grid;
    const cols = grid[0].length;
    const rows = grid.length;

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, cols * TILE, rows * TILE);

    drawWalls(ctx, grid);
    drawDoor(ctx, grid);
    drawDots(ctx, grid, frame);
    drawPacman(ctx, game.pacman, frame);
    game.ghosts.forEach((ghost, index) => drawGhost(ctx, ghost, GHOST_COLORS[index] || '#ff0000', game));
    drawPopups(ctx, game);
    drawHUD(ctx, game, cols);
};

window.draw = draw;
