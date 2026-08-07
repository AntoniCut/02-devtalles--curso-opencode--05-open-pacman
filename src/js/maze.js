/*
    *  ------------------------------------------  *
    *  -----  maze.js  --  /src/js/maze.js  -----  *
    *  ------------------------------------------  *
*/
// Laberinto 28x31 fiel a la geometria del nivel 1 de Pac-Man.
// Se escribe como 31 strings de 28 chars (legible) y se parsea a numeros.
//   '#' pared(1) · '.' dot(2) · ' ' vacio transitable(0) · '-' puerta pen(3)
//   'o' power pellet(4)
// Coordenadas: celda (x,y), origen arriba-izquierda. x in [0,27], y in [0,30].
// Simetrico respecto al eje vertical central (entre cols 13 y 14).

/// <reference path="../../types/types.d.js" />

const MAZE_STR = [
  '############################', // 0  borde
  '#o...........##...........o#', // 1  power pellets en las esquinas
  '#.####.#####.##.#####.####.#', // 2
  '#.####.#####.##.#####.####.#', // 3
  '#.####.#####.##.#####.####.#', // 4
  '#..........................#', // 5
  '#.####.##.########.##.####.#', // 6
  '#.####.##.########.##.####.#', // 7
  '#......##....##....##......#', // 8
  '######.#####.##.#####.######', // 9
  '######.#####.##.#####.######', // 10
  '######.##..........##.######', // 11
  '######.##.###--###.##.######', // 12  puerta pen cols 13-14
  '######.##.#      #.##.######', // 13  interior pen
  '          #      #          ', // 14  tunel (extremos abiertos) + pen
  '######.##.#      #.##.######', // 15  interior pen
  '######.##.########.##.######', // 16  fondo pen
  '######.##..........##.######', // 17
  '######.#####.##.#####.######', // 18
  '######.#####.##.#####.######', // 19
  '#............##............#', // 20
  '#.####.#####.##.#####.####.#', // 21
  '#.####.#####.##.#####.####.#', // 22
  '#...##................##...#', // 23  fila inicio Pacman (13,23)
  '###.##.##.########.##.##.###', // 24
  '###.##.##.########.##.##.###', // 25
  '#......##....##....##......#', // 26
  '#.##########.##.##########.#', // 27
  '#.##########.##.##########.#', // 28
  '#o........................o#', // 29  power pellets en las esquinas
  '############################', // 30  borde
];

/**
 * -------------------------------------
 * -----  `parseTile( tileChar )`  -----
 * -------------------------------------
 * - Convierte un caracter del laberinto en su valor numerico.
 * @param {string} tileChar - Caracter de la celda ('#', '.', '-', 'o' o espacio).
 * @return {number} - 1 pared, 2 dot, 3 puerta, 4 power pellet, 0 vacio.
 */
const parseTile = ( tileChar ) => {
  if ( tileChar === '#' ) return 1;
  if ( tileChar === '.' ) return 2;
  if ( tileChar === '-' ) return 3;
  if ( tileChar === 'o' ) return 4; // power pellet
  return 0; // espacio = vacio transitable
};

// Matriz numerica pristina (no se muta; cada partida copia esto).
const MAZE = MAZE_STR.map( ( row ) => row.split( '' ).map( parseTile ) );

/** - Fila del tunel lateral: salir por un borde hace wrap al otro lado */
const TUNNEL_ROW = 14;

/** - Celda de inicio de Pacman (arranca sin dot) */
const PACMAN_START = { x: 13, y: 23 };

// releaseDelay en frames a 60fps (240 = 4s).
/** @type {Array<{ x: number, y: number, kind: 'hunter' | 'ambusher' | 'shy' | 'random', releaseDelay: number }>} */
const GHOST_STARTS = [
  { x: 13, y: 13, kind: 'hunter',   releaseDelay: 0 },
  { x: 14, y: 13, kind: 'ambusher', releaseDelay: 240 },
  { x: 13, y: 14, kind: 'shy',      releaseDelay: 480 },
  { x: 14, y: 14, kind: 'random',   releaseDelay: 720 },
];
// Interior real de la pen (cols 11-16 x filas 13-15) donde deambulan
// los fantasmas sin liberar.
const PEN = { xMin: 11, xMax: 16, yMin: 13, yMax: 15 };
// Celdas de la puerta (fila 12): la unica salida transitable para fantasmas.
const PEN_DOOR = [ { x: 13, y: 12 }, { x: 14, y: 12 } ];

window.MAZE = MAZE;
window.TUNNEL_ROW = TUNNEL_ROW;
window.PACMAN_START = PACMAN_START;
window.GHOST_STARTS = GHOST_STARTS;
window.PEN = PEN;
window.PEN_DOOR = PEN_DOOR;
