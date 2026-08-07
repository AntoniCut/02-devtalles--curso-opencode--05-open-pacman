/*
    *  ------------------------------------------  *
    *  -----  main.js  --  /src/js/main.js  -----  *
    *  ------------------------------------------  *
*/
// Bucle, teclado y pantallas. Usa createGame/update/draw (globals).

/// <reference path="../../types/types.d.js" />

/*
    *  ---------------------------------  *
    *  -----  Referencias al HTML  -----  *
    *  ---------------------------------  *
*/

/** @type {HTMLCanvasElement} - `Canvas del juego` */
const canvas = /** @type {HTMLCanvasElement} */ (
    document.getElementById('game')
);
/** @type {CanvasRenderingContext2D} - `Contexto 2D del canvas` */
const ctx = canvas.getContext('2d');
/** @type {HTMLDivElement} - `Overlay de pantallas (inicio, ganar, perder)` */
const overlay = /** @type {HTMLDivElement} */ (
    document.getElementById('overlay')
);
/** @type {HTMLHeadingElement} - `Titulo del overlay` */
const overlayTitle = /** @type {HTMLHeadingElement} */ (
    document.getElementById('overlay-title')
);
/** @type {HTMLButtonElement} - `Boton de accion del overlay (Start/Reiniciar)` */
const actionBtn = /** @type {HTMLButtonElement} */ (
    document.getElementById('action-btn')
);

/** - Partida actual (se reinicia al pulsar Start/Reiniciar) */
let game = createGame();
/** - Contador global de frames (animaciones y parpadeos) */
let frame = 0;

/** - Mapa tecla de flecha -> direccion de movimiento */
const KEY_DIR = {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowUp: 'up',
    ArrowDown: 'down',
};

document.addEventListener('keydown', (event) => {
    const direction = KEY_DIR[event.key];
    if (!direction) return;
    event.preventDefault();
    if (game.state === 'playing') game.pacman.nextDir = direction;
});

/**
 * ---------------------------------------------------------
 * -----  `showOverlay( title, className, btnLabel )`  -----
 * ---------------------------------------------------------
 * - Muestra el overlay con el titulo y el texto del boton dados,
 *   reutilizando los nodos del HTML (sin innerHTML).
 * @param {string} title - Titulo de la pantalla (p. ej. GANASTE).
 * @param {string} className - Clase css del titulo ('win', 'lose' o '').
 * @param {string} btnLabel - Texto del boton de accion.
 * @return {void}
 */
const showOverlay = (title, className, btnLabel) => {
    overlayTitle.textContent = title;
    overlayTitle.className = className;
    actionBtn.textContent = btnLabel;
    overlay.classList.add('show');
};

/**
 * ---------------------------
 * -----  `startGame()`  -----
 * ---------------------------
 * - Crea una partida nueva y oculta el overlay para empezar a jugar.
 * @return {void}
 */
const startGame = () => {
    game = createGame();
    game.state = 'playing';
    overlay.classList.remove('show');
};

actionBtn.addEventListener('click', startGame);

/**
 * ----------------------
 * -----  `loop()`  -----
 * ----------------------
 * - Bucle del juego: avanza un frame, gestiona las pantallas finales y
 *   redibuja el canvas en cada frame.
 * @return {void}
 */
const loop = () => {
    frame++;
    if (game.state === 'playing') {
        update(game);
    }
    // Tras el update, la partida pudo pasar a ganada o perdida.
    if (game.state === 'won') showOverlay('GANASTE', 'win', 'Reiniciar');
    else if (game.state === 'lost') showOverlay('PERDISTE', 'lose', 'Reiniciar');
    draw(ctx, game, frame);
    requestAnimationFrame(loop);
};

loop();
