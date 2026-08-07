/*
    *  ------------------------------------------  *
    *  -----  game.js  --  /src/js/game.js  -----  *
    *  ------------------------------------------  *
*/
// Estado y reglas. Depende de globals de maze.js: MAZE, TUNNEL_ROW,
// PACMAN_START, GHOST_STARTS, PEN, PEN_DOOR.

/// <reference path="../../types/types.d.js" />

/** - Direcciones cardinales: nombre -> delta (x,y) por frame */
const DIRS = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
};
/** - Direccion opuesta a cada cardinal (para el giro de 180 grados) */
const OPPOSITE = { left: 'right', right: 'left', up: 'down', down: 'up' };

/** - Velocidad de Pacman en celdas/frame (alinea cada 8 frames) */
const PACMAN_SPEED = 0.125; // 1/8 celda/frame
/** - Velocidad base de los fantasmas (alinea cada 10 frames) */
const GHOST_SPEED = 0.1;    // 1/10 celda/frame
/** - Velocidad en modo asustado (alinea cada 20 frames) */
const FRIGHTENED_SPEED = 0.05; // 1/20 celda/frame
/** - Velocidad de los ojos volviendo al pen (alinea cada 5 frames) */
const EYES_SPEED = 0.2;        // 1/5 celda/frame
/** - Duracion del modo asustado en frames (8s a 60fps) */
const FRIGHTENED_FRAMES = 480;
/** - Frames finales del modo asustado con parpadeo (2s) */
const BLINK_FRAMES = 120;

/**
 * ----------------------------
 * -----  `createGame()`  -----
 * ----------------------------
 * - Crea una partida nueva: copia MAZE (pristino) a game.grid para poder
 *   comer dots sin destruir el original, y reinicia actores.
 * @returns {Game} - Partida con grid copiado y actores en sus inicios.
 */
const createGame = () => {
  // Copia del laberinto: los dots se comen sobre esta copia, MAZE no se toca.
  const grid = MAZE.map( ( row ) => row.slice() );
  // La celda de inicio de Pacman arranca sin dot.
  grid[ PACMAN_START.y ][ PACMAN_START.x ] = 0;

  // Contador de dots y power pellets de la copia.
  let dots = 0;
  for ( const row of grid ) for ( const tile of row ) if ( tile === 2 || tile === 4 ) dots++;

  return {
    state: 'start',
    score: 0,
    lives: 3,
    frame: 0,
    frightenedFrames: 0,
    ghostScore: 200,
    popups: [],
    dotsRemaining: dots,
    grid,
    pacman: {
      x: PACMAN_START.x,
      y: PACMAN_START.y,
      dir: 'left',
      nextDir: null,
      speed: PACMAN_SPEED,
    },
    // Un fantasma por entrada de GHOST_STARTS, sin liberar y con su releaseFrame.
    ghosts: GHOST_STARTS.map( ( start ) => ( {
      x: start.x,
      y: start.y,
      dir: 'up',
      speed: GHOST_SPEED,
      kind: start.kind,
      released: false,
      releaseFrame: start.releaseDelay,
      mode: 'normal',
    } ) ),
  };
};

/**
 * --------------------------------
 * -----  `aligned( value )`  -----
 * --------------------------------
 * - Indica si una coordenada esta centrada en su celda (alineada).
 * @param {number} value - Coordenada x o y en celdas.
 * @return {boolean} - true si la coordenada coincide con el centro de su celda.
 */
const aligned = ( value ) => {
  return Math.abs( value - Math.round( value ) ) < 1e-3;
};

/**
 * -------------------------------------------
 * -----  `isWall( grid, x, y, actor )`  -----
 * -------------------------------------------
 * - Una celda es muro para el actor dado? pacman: bloqueado por pared (1) y
 *   puerta (3); ghost: bloqueado solo por pared (1).
 * @param {number[][]} grid - Matriz del laberinto de la partida.
 * @param {number} x - Columna de la celda.
 * @param {number} y - Fila de la celda.
 * @param {'pacman' | 'ghost'} actor - Actor que intenta cruzar.
 * @return {boolean} - true si la celda bloquea al actor.
 */
const isWall = ( grid, x, y, actor ) => {
  if ( y < 0 || y >= grid.length ) return true;
  if ( x < 0 || x >= grid[ 0 ].length ) return true;
  const cellValue = grid[ y ][ x ];
  if ( cellValue === 1 ) return true;
  if ( cellValue === 3 && actor === 'pacman' ) return true;
  return false;
};

/**
 * -------------------------------------------------
 * -----  `canMove( grid, x, y, dir, actor )`  -----
 * -------------------------------------------------
 * - Puede el actor avanzar desde (x,y) en la direccion dir?
 * @param {number[][]} grid - Matriz del laberinto de la partida.
 * @param {number} x - Columna de la celda de origen.
 * @param {number} y - Fila de la celda de origen.
 * @param {Dir} dir - Direccion a probar.
 * @param {'pacman' | 'ghost'} actor - Actor que intenta moverse.
 * @return {boolean} - true si la celda destino es transitable para el actor.
 */
const canMove = ( grid, x, y, dir, actor ) => {
  const directionDelta = DIRS[ dir ];
  if ( !directionDelta ) return false;
  const targetX = x + directionDelta.x;
  const targetY = y + directionDelta.y;
  // Tunel: salir por un borde en la fila del tunel siempre es valido.
  if ( targetY === TUNNEL_ROW && ( targetX < 0 || targetX >= grid[ 0 ].length ) ) return true;
  return !isWall( grid, targetX, targetY, actor );
};

/**
 * ---------------------------------
 * -----  `wrapTunnel( pos )`  -----
 * ---------------------------------
 * - Aplica el wrap lateral del tunel: salir por un borde en la fila del
 *   tunel te recoloca en el borde opuesto.
 * @param {Pos} pos - Posicion del actor (se muta en sitio).
 * @return {void}
 */
const wrapTunnel = ( pos ) => {
  const width = MAZE[ 0 ].length;
  if ( Math.round( pos.y ) === TUNNEL_ROW ) {
    if ( pos.x < 0 ) pos.x += width;
    else if ( pos.x >= width ) pos.x -= width;
  }
};

/**
 * ----------------------------------
 * -----  `movePacman( game )`  -----
 * ----------------------------------
 * - Mueve a Pacman un frame: aplica giro pendiente, come dots y power
 *   pellets y avanza a su velocidad.
 * @param {Game} game - Estado de la partida (se muta en sitio).
 * @return {void}
 */
const movePacman = ( game ) => {
  const pacman = game.pacman;
  const grid = game.grid;
  const width = grid[ 0 ].length;

  if ( aligned( pacman.x ) && aligned( pacman.y ) ) {
    pacman.x = Math.round( pacman.x );
    pacman.y = Math.round( pacman.y );

    // Aplicar giro pendiente si es posible.
    if ( pacman.nextDir && canMove( grid, pacman.x, pacman.y, pacman.nextDir, 'pacman' ) ) {
      pacman.dir = pacman.nextDir;
      pacman.nextDir = null;
    }
    // Comer dot.
    if ( grid[ pacman.y ][ pacman.x ] === 2 ) {
      grid[ pacman.y ][ pacman.x ] = 0;
      game.score += 10;
      game.dotsRemaining--;
    }
    // Comer power pellet: 50 pts y modo asustado para los liberados.
    else if ( grid[ pacman.y ][ pacman.x ] === 4 ) {
      grid[ pacman.y ][ pacman.x ] = 0;
      game.score += 50;
      game.dotsRemaining--;
      game.frightenedFrames = 480;
      game.ghostScore = 200;
      game.ghosts.forEach( ( ghost ) => {
        if ( ghost.released && ghost.mode !== 'eyes' ) setGhostMode( ghost, 'frightened' );
      } );
    }
    // Si no puede seguir, se detiene en la celda.
    if ( !canMove( grid, pacman.x, pacman.y, pacman.dir, 'pacman' ) ) return;
  }

  const directionDelta = DIRS[ pacman.dir ];
  pacman.x += directionDelta.x * pacman.speed;
  pacman.y += directionDelta.y * pacman.speed;
  wrapTunnel( pacman );
};

/**
 * ---------------------------------
 * -----  `isPenCell( x, y )`  -----
 * ---------------------------------
 * - Una celda esta dentro de la pen (zona interior)?
 * @param {number} x - Columna de la celda.
 * @param {number} y - Fila de la celda.
 * @return {boolean} - true si la celda pertenece al interior de la pen.
 */
const isPenCell = ( x, y ) => {
  return x >= PEN.xMin && x <= PEN.xMax && y >= PEN.yMin && y <= PEN.yMax;
};

/**
 * ---------------------------------------------
 * -----  `occupied( game, x, y, ghost )`  -----
 * ---------------------------------------------
 * - El centro de otro fantasma esta dentro de la celda (x,y)?
 * @param {Game} game - Estado de la partida.
 * @param {number} x - Columna de la celda a comprobar.
 * @param {number} y - Fila de la celda a comprobar.
 * @param {Ghost} ghost - Fantasma que consulta (se excluye a si mismo).
 * @return {boolean} - true si otro fantasma esta en la celda.
 */
const occupied = ( game, x, y, ghost ) => {
  for ( const otherGhost of game.ghosts ) {
    if ( otherGhost === ghost ) continue;
    if ( Math.abs( otherGhost.x - x ) < 0.5 && Math.abs( otherGhost.y - y ) < 0.5 ) return true;
  }
  return false;
};

/**
 * -----------------------------------------------------------------
 * -----  `pickDir( choices, ghost, targetX, targetY, away )`  -----
 * -----------------------------------------------------------------
 * - Elige de choices la direccion cuyo destino queda mas cerca (o mas
 *   lejos si away) de la celda objetivo.
 * @param {Dir[]} choices - Direcciones candidatas.
 * @param {Ghost} ghost - Fantasma que decide.
 * @param {number} targetX - Columna del objetivo.
 * @param {number} targetY - Fila del objetivo.
 * @param {boolean} away - true para maximizar la distancia (huir).
 * @return {Dir} - Direccion elegida.
 */
const pickDir = ( choices, ghost, targetX, targetY, away ) => {
  let best = choices[ 0 ];
  let bestDist = away ? -Infinity : Infinity;
  for ( const dir of choices ) {
    const directionDelta = DIRS[ dir ];
    const dist = Math.abs( ghost.x + directionDelta.x - targetX ) + Math.abs( ghost.y + directionDelta.y - targetY );
    if ( away ? dist > bestDist : dist < bestDist ) {
      bestDist = dist;
      best = dir;
    }
  }
  return best;
};

/**
 * ------------------------------------------
 * -----  `decideGhost( game, ghost )`  -----
 * ------------------------------------------
 * - Decide la direccion de un fantasma segun su situacion: salida de la
 *   pen, modo asustado, ojos o su personalidad (kind).
 * @param {Game} game - Estado de la partida.
 * @param {Ghost} ghost - Fantasma que decide (se muta su dir).
 * @return {void}
 */
const decideGhost = ( game, ghost ) => {
  const grid = game.grid;
  const pacman = game.pacman;

  // Ojos que llegan al pen: reaparecen como fantasma normal y liberado.
  if ( ghost.mode === 'eyes' && isPenCell( Math.round( ghost.x ), Math.round( ghost.y ) ) ) {
    ghost.mode = 'normal';
  }
  // Candidatas: no retroceder, celda transitable y (si no esta liberado)
  // no salir del pen.
  const base = ( /** @type {Dir[]} */ ( Object.keys( DIRS ) ) ).filter(
    ( dir ) => dir !== OPPOSITE[ ghost.dir ] && canMove( grid, ghost.x, ghost.y, dir, 'ghost' )
    && ( ghost.released || isPenCell( ghost.x + DIRS[ dir ].x, ghost.y + DIRS[ dir ].y ) )
  );
  // Anti-solape: celda objetivo con otro fantasma dentro cuenta como bloqueada.
  // Degradacion: si todas las opciones estan ocupadas, se ignora la ocupacion.
  const free = base.filter( ( dir ) => !occupied( game, ghost.x + DIRS[ dir ].x, ghost.y + DIRS[ dir ].y, ghost ) );
  const options = free.length ? free : base;
  // Sin salida (callejon): permitir el giro de 180.
  const choices = options.length ? options : ( /** @type {Dir[]} */ ( [ OPPOSITE[ ghost.dir ] ] ) );

  const pacmanX = Math.round( pacman.x );
  const pacmanY = Math.round( pacman.y );

  // Salida de la pen: mientras este liberado y dentro, se dirige a la celda
  // de la puerta mas cercana; la personalidad se activa al salir.
  if ( ghost.released && isPenCell( Math.round( ghost.x ), Math.round( ghost.y ) ) ) {
    let door = PEN_DOOR[ 0 ];
    let doorDist = Infinity;
    for ( const doorCell of PEN_DOOR ) {
      const dist = Math.abs( ghost.x - doorCell.x ) + Math.abs( ghost.y - doorCell.y );
      if ( dist < doorDist ) {
        doorDist = dist;
        door = doorCell;
      }
    }
    ghost.dir = pickDir( choices, ghost, door.x, door.y, false );
  } else if ( ghost.mode === 'frightened' ) {
    // Asustado: huye de Pacman.
    ghost.dir = pickDir( choices, ghost, pacmanX, pacmanY, true );
  } else if ( ghost.mode === 'eyes' ) {
    // Ojos: vuelve a su spawn en el pen.
    const spawn = GHOST_STARTS.find( ( start ) => start.kind === ghost.kind );
    ghost.dir = pickDir( choices, ghost, spawn.x, spawn.y, false );
  } else if ( ghost.kind === 'hunter' ) {
    ghost.dir = pickDir( choices, ghost, pacmanX, pacmanY, false );
  } else if ( ghost.kind === 'ambusher' ) {
    // Emboscador: apunta a 2 celdas por delante de Pacman.
    const pacmanDirection = DIRS[ pacman.dir ];
    ghost.dir = pickDir( choices, ghost, pacmanX + pacmanDirection.x * 2, pacmanY + pacmanDirection.y * 2, false );
  } else if ( ghost.kind === 'shy' ) {
    // Timido: huye si esta a menos de 8 celdas, si no va aleatorio.
    const dist = Math.abs( ghost.x - pacmanX ) + Math.abs( ghost.y - pacmanY );
    if ( dist < 8 ) {
      ghost.dir = pickDir( choices, ghost, pacmanX, pacmanY, true );
    } else {
      ghost.dir = choices[ Math.floor( Math.random() * choices.length ) ];
    }
  } else {
    ghost.dir = choices[ Math.floor( Math.random() * choices.length ) ];
  }
};

/**
 * -----------------------------------
 * -----  `ghostSpeed( ghost )`  -----
 * -----------------------------------
 * - Velocidad de un fantasma segun su modo: asustado mas lento, ojos mas
 *   rapido, normal la base.
 * @param {Ghost} ghost - Fantasma consultado.
 * @return {number} - Velocidad en celdas/frame.
 */
const ghostSpeed = ( ghost ) => {
  if ( ghost.mode === 'frightened' ) return FRIGHTENED_SPEED;
  if ( ghost.mode === 'eyes' ) return EYES_SPEED;
  return GHOST_SPEED;
};

/**
 * -------------------------------------------
 * -----  `setGhostMode( ghost, mode )`  -----
 * -------------------------------------------
 * - Cambio de modo: la nueva velocidad parte desde el centro de la celda
 *   para no perder la alineacion (las velocidades alinean por fases enteras).
 * @param {Ghost} ghost - Fantasma a cambiar (se muta en sitio).
 * @param {GhostMode} mode - Nuevo modo del fantasma.
 * @return {void}
 */
const setGhostMode = ( ghost, mode ) => {
  ghost.mode = mode;
  ghost.x = Math.round( ghost.x );
  ghost.y = Math.round( ghost.y );
};

/**
 * ----------------------------------------
 * -----  `moveGhost( game, ghost )`  -----
 * ----------------------------------------
 * - Mueve un fantasma un frame: en cruces alineados decide direccion y
 *   avanza a su velocidad de modo.
 * @param {Game} game - Estado de la partida.
 * @param {Ghost} ghost - Fantasma a mover (se muta en sitio).
 * @return {void}
 */
const moveGhost = ( game, ghost ) => {
  const grid = game.grid;
  const width = grid[ 0 ].length;

  if ( aligned( ghost.x ) && aligned( ghost.y ) ) {
    ghost.x = Math.round( ghost.x );
    ghost.y = Math.round( ghost.y );
    decideGhost( game, ghost );
    if ( !canMove( grid, ghost.x, ghost.y, ghost.dir, 'ghost' ) ) return;
  }

  const directionDelta = DIRS[ ghost.dir ];
  ghost.x += directionDelta.x * ghostSpeed( ghost );
  ghost.y += directionDelta.y * ghostSpeed( ghost );
  wrapTunnel( ghost );
};

/**
 * --------------------------------------
 * -----  `resetPositions( game )`  -----
 * --------------------------------------
 * - Devuelve a Pacman y a los 4 fantasmas a sus posiciones iniciales al
 *   perder una vida, y cancela el modo asustado.
 * @param {Game} game - Estado de la partida (se muta en sitio).
 * @return {void}
 */
const resetPositions = ( game ) => {
  const pacman = game.pacman;
  pacman.x = PACMAN_START.x;
  pacman.y = PACMAN_START.y;
  pacman.dir = 'left';
  pacman.nextDir = null;
  game.frame = 0;
  game.frightenedFrames = 0;
  game.ghostScore = 200;
  game.popups = [];
  game.ghosts.forEach( ( ghost, index ) => {
    ghost.x = GHOST_STARTS[ index ].x;
    ghost.y = GHOST_STARTS[ index ].y;
    ghost.dir = 'up';
    ghost.released = false;
    ghost.mode = 'normal';
  } );
};

/**
 * --------------------------------------
 * -----  `collides( posA, posB )`  -----
 * --------------------------------------
 * - Dos posiciones colisionan si estan a menos de media celda entre si.
 * @param {Pos} posA - Primera posicion.
 * @param {Pos} posB - Segunda posicion.
 * @return {boolean} - true si las posiciones chocan.
 */
const collides = ( posA, posB ) => {
  return Math.abs( posA.x - posB.x ) < 0.5 && Math.abs( posA.y - posB.y ) < 0.5;
};

/**
 * ------------------------------
 * -----  `update( game )`  -----
 * ------------------------------
 * - Avanza la partida un frame: libera fantasmas por tiempo, gestiona el
 *   modo asustado y los popups, mueve actores y evalua colisiones.
 * @param {Game} game - Estado de la partida (se muta en sitio).
 * @return {void}
 */
const update = ( game ) => {
  game.frame++;
  game.ghosts.forEach( ( ghost ) => {
    if ( !ghost.released && game.frame >= ghost.releaseFrame ) ghost.released = true;
  } );

  // Temporizador del modo asustado: al agotarse, todos vuelven a normal.
  if ( game.frightenedFrames > 0 ) {
    game.frightenedFrames--;
    if ( game.frightenedFrames === 0 ) {
      game.ghosts.forEach( ( ghost ) => {
        if ( ghost.mode === 'frightened' ) setGhostMode( ghost, 'normal' );
      } );
    }
  }
  // Los popups de puntuacion flotante expiran.
  game.popups = game.popups.filter( ( popup ) => popup.frames-- > 0 );

  movePacman( game );
  game.ghosts.forEach( ( ghost ) => moveGhost( game, ghost ) );

  for ( const ghost of game.ghosts ) {
    // Los ojos no colisionan con Pacman.
    if ( ghost.mode === 'eyes' ) continue;
    if ( collides( game.pacman, ghost ) ) {
      if ( ghost.mode === 'frightened' ) {
        // Comer fantasma asustado: puntuacion duplicada y vuelve como ojos.
        game.score += game.ghostScore;
        game.popups.push( { x: ghost.x, y: ghost.y, text: '' + game.ghostScore, frames: 60 } );
        game.ghostScore *= 2;
        setGhostMode( ghost, 'eyes' );
      } else {
        game.lives--;
        if ( game.lives <= 0 ) {
          game.state = 'lost';
          return;
        }
        resetPositions( game );
        break;
      }
    }
  }

  if ( game.dotsRemaining <= 0 ) game.state = 'won';
};

window.createGame = createGame;
window.update = update;
window.DIRS = DIRS;
