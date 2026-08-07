// game.js
// Estado y reglas. Depende de globals de maze.js: MAZE, TUNNEL_ROW,
// PACMAN_START, GHOST_STARTS.

const DIRS = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
};
const OPPOSITE = { left: 'right', right: 'left', up: 'down', down: 'up' };

const PACMAN_SPEED = 0.125; // 1/8 celda/frame -> alinea cada 8 frames
const GHOST_SPEED = 0.1;    // 1/10 celda/frame
const FRIGHTENED_SPEED = 0.05; // 1/20 celda/frame -> alinea cada 20 frames
const EYES_SPEED = 0.2;        // 1/5 celda/frame -> alinea cada 5 frames
const FRIGHTENED_FRAMES = 480; // 8s a 60fps
const BLINK_FRAMES = 120;      // parpadeo en los ultimos 2s

// Crea una partida nueva. Copia MAZE (pristino) a game.grid para poder comer
// dots sin destruir el original, y reiniciar.
function createGame() {
  const grid = MAZE.map( ( row ) => row.slice() );
  // La celda de inicio de Pacman arranca sin dot.
  grid[ PACMAN_START.y ][ PACMAN_START.x ] = 0;

  let dots = 0;
  for ( const row of grid ) for ( const v of row ) if ( v === 2 || v === 4 ) dots++;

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
    ghosts: GHOST_STARTS.map( ( g ) => ( {
      x: g.x,
      y: g.y,
      dir: 'up',
      speed: GHOST_SPEED,
      kind: g.kind,
      released: false,
      releaseFrame: g.releaseDelay,
      mode: 'normal',
    } ) ),
  };
}

function aligned( v ) {
  return Math.abs( v - Math.round( v ) ) < 1e-3;
}

// Una celda es muro para el actor dado?
//   pacman: bloqueado por pared (1) y puerta (3)
//   ghost:  bloqueado solo por pared (1)
function isWall( grid, x, y, actor ) {
  if ( y < 0 || y >= grid.length ) return true;
  if ( x < 0 || x >= grid[ 0 ].length ) return true;
  const v = grid[ y ][ x ];
  if ( v === 1 ) return true;
  if ( v === 3 && actor === 'pacman' ) return true;
  return false;
}

// Puede el actor avanzar desde (x,y) en la direccion dir?
function canMove( grid, x, y, dir, actor ) {
  const d = DIRS[ dir ];
  if ( !d ) return false;
  const tx = x + d.x;
  const ty = y + d.y;
  // Tunel: salir por un borde en la fila del tunel siempre es valido.
  if ( ty === TUNNEL_ROW && ( tx < 0 || tx >= grid[ 0 ].length ) ) return true;
  return !isWall( grid, tx, ty, actor );
}

function wrapTunnel( a, width ) {
  if ( Math.round( a.y ) === TUNNEL_ROW ) {
    if ( a.x < 0 ) a.x += width;
    else if ( a.x >= width ) a.x -= width;
  }
}

function movePacman( game ) {
  const p = game.pacman;
  const grid = game.grid;
  const width = grid[ 0 ].length;

  if ( aligned( p.x ) && aligned( p.y ) ) {
    p.x = Math.round( p.x );
    p.y = Math.round( p.y );

    // Aplicar giro pendiente si es posible.
    if ( p.nextDir && canMove( grid, p.x, p.y, p.nextDir, 'pacman' ) ) {
      p.dir = p.nextDir;
      p.nextDir = null;
    }
    // Comer dot.
    if ( grid[ p.y ][ p.x ] === 2 ) {
      grid[ p.y ][ p.x ] = 0;
      game.score += 10;
      game.dotsRemaining--;
    }
    // Comer power pellet: 50 pts y modo asustado para los liberados.
    else if ( grid[ p.y ][ p.x ] === 4 ) {
      grid[ p.y ][ p.x ] = 0;
      game.score += 50;
      game.dotsRemaining--;
      game.frightenedFrames = 480;
      game.ghostScore = 200;
      game.ghosts.forEach( ( g ) => {
        if ( g.released && g.mode !== 'eyes' ) setGhostMode( g, 'frightened' );
      } );
    }
    // Si no puede seguir, se detiene en la celda.
    if ( !canMove( grid, p.x, p.y, p.dir, 'pacman' ) ) return;
  }

  const d = DIRS[ p.dir ];
  p.x += d.x * p.speed;
  p.y += d.y * p.speed;
  wrapTunnel( p, width );
}

// Una celda esta dentro de la pen (zona interior)?
function isPenCell( x, y ) {
  return x >= PEN.xMin && x <= PEN.xMax && y >= PEN.yMin && y <= PEN.yMax;
}

// El centro de otro fantasma esta dentro de la celda (x,y)?
function occupied( game, x, y, g ) {
  for ( const h of game.ghosts ) {
    if ( h === g ) continue;
    if ( Math.abs( h.x - x ) < 0.5 && Math.abs( h.y - y ) < 0.5 ) return true;
  }
  return false;
}

// Elige de choices la direccion cuyo destino queda mas cerca (o mas lejos si away) de (tx,ty).
function pickDir( choices, g, tx, ty, away ) {
  let best = choices[ 0 ];
  let bestDist = away ? -Infinity : Infinity;
  for ( const dir of choices ) {
    const d = DIRS[ dir ];
    const dist = Math.abs( g.x + d.x - tx ) + Math.abs( g.y + d.y - ty );
    if ( away ? dist > bestDist : dist < bestDist ) {
      bestDist = dist;
      best = dir;
    }
  }
  return best;
}

function decideGhost( game, g ) {
  const grid = game.grid;
  const p = game.pacman;

  // Ojos que llegan al pen: reaparecen como fantasma normal y liberado.
  if ( g.mode === 'eyes' && isPenCell( Math.round( g.x ), Math.round( g.y ) ) ) {
    g.mode = 'normal';
  }
  const base = Object.keys( DIRS ).filter(
    ( dir ) => dir !== OPPOSITE[ g.dir ] && canMove( grid, g.x, g.y, dir, 'ghost' )
    && ( g.released || isPenCell( g.x + DIRS[ dir ].x, g.y + DIRS[ dir ].y ) )
  );
  // Anti-solape: celda objetivo con otro fantasma dentro cuenta como bloqueada.
  // Degradacion: si todas las opciones estan ocupadas, se ignora la ocupacion.
  const free = base.filter( ( dir ) => !occupied( game, g.x + DIRS[ dir ].x, g.y + DIRS[ dir ].y, g ) );
  const options = free.length ? free : base;
  // Sin salida (callejon): permitir el giro de 180.
  const choices = options.length ? options : [ '' + OPPOSITE[ g.dir ] ];

  const px = Math.round( p.x );
  const py = Math.round( p.y );

  // Salida de la pen: mientras este liberado y dentro, se dirige a la celda
  // de la puerta mas cercana; la personalidad se activa al salir.
  if ( g.released && isPenCell( Math.round( g.x ), Math.round( g.y ) ) ) {
    let door = PEN_DOOR[ 0 ];
    let doorDist = Infinity;
    for ( const d of PEN_DOOR ) {
      const dist = Math.abs( g.x - d.x ) + Math.abs( g.y - d.y );
      if ( dist < doorDist ) {
        doorDist = dist;
        door = d;
      }
    }
    g.dir = pickDir( choices, g, door.x, door.y, false );
  } else if ( g.mode === 'frightened' ) {
    // Asustado: huye de Pacman.
    g.dir = pickDir( choices, g, px, py, true );
  } else if ( g.mode === 'eyes' ) {
    // Ojos: vuelve a su spawn en el pen.
    const spawn = GHOST_STARTS.find( ( s ) => s.kind === g.kind );
    g.dir = pickDir( choices, g, spawn.x, spawn.y, false );
  } else if ( g.kind === 'hunter' ) {
    g.dir = pickDir( choices, g, px, py, false );
  } else if ( g.kind === 'ambusher' ) {
    const pd = DIRS[ p.dir ];
    g.dir = pickDir( choices, g, px + pd.x * 2, py + pd.y * 2, false );
  } else if ( g.kind === 'shy' ) {
    const dist = Math.abs( g.x - px ) + Math.abs( g.y - py );
    if ( dist < 8 ) {
      g.dir = pickDir( choices, g, px, py, true );
    } else {
      g.dir = choices[ Math.floor( Math.random() * choices.length ) ];
    }
  } else {
    g.dir = choices[ Math.floor( Math.random() * choices.length ) ];
  }
}

function ghostSpeed( g ) {
  if ( g.mode === 'frightened' ) return FRIGHTENED_SPEED;
  if ( g.mode === 'eyes' ) return EYES_SPEED;
  return GHOST_SPEED;
}

// Cambio de modo: la nueva velocidad parte desde el centro de la celda
// para no perder la alineacion (las velocidades alinean por fases enteras).
function setGhostMode( g, mode ) {
  g.mode = mode;
  g.x = Math.round( g.x );
  g.y = Math.round( g.y );
}

function moveGhost( game, g ) {
  const grid = game.grid;
  const width = grid[ 0 ].length;

  if ( aligned( g.x ) && aligned( g.y ) ) {
    g.x = Math.round( g.x );
    g.y = Math.round( g.y );
    decideGhost( game, g );
    if ( !canMove( grid, g.x, g.y, g.dir, 'ghost' ) ) return;
  }

  const d = DIRS[ g.dir ];
  g.x += d.x * ghostSpeed( g );
  g.y += d.y * ghostSpeed( g );
  wrapTunnel( g, width );
}

function resetPositions( game ) {
  const p = game.pacman;
  p.x = PACMAN_START.x;
  p.y = PACMAN_START.y;
  p.dir = 'left';
  p.nextDir = null;
  game.frame = 0;
  game.frightenedFrames = 0;
  game.ghostScore = 200;
  game.popups = [];
  game.ghosts.forEach( ( g, i ) => {
    g.x = GHOST_STARTS[ i ].x;
    g.y = GHOST_STARTS[ i ].y;
    g.dir = 'up';
    g.released = false;
    g.mode = 'normal';
  } );
}

function collides( a, b ) {
  return Math.abs( a.x - b.x ) < 0.5 && Math.abs( a.y - b.y ) < 0.5;
}

function update( game ) {
  game.frame++;
  game.ghosts.forEach( ( g ) => {
    if ( !g.released && game.frame >= g.releaseFrame ) g.released = true;
  } );

  // Temporizador del modo asustado: al agotarse, todos vuelven a normal.
  if ( game.frightenedFrames > 0 ) {
    game.frightenedFrames--;
    if ( game.frightenedFrames === 0 ) {
      game.ghosts.forEach( ( g ) => {
        if ( g.mode === 'frightened' ) setGhostMode( g, 'normal' );
      } );
    }
  }
  // Los popups de puntuacion flotante expiran.
  game.popups = game.popups.filter( ( p ) => p.frames-- > 0 );

  movePacman( game );
  game.ghosts.forEach( ( g ) => moveGhost( game, g ) );

  for ( const g of game.ghosts ) {
    // Los ojos no colisionan con Pacman.
    if ( g.mode === 'eyes' ) continue;
    if ( collides( game.pacman, g ) ) {
      if ( g.mode === 'frightened' ) {
        // Comer fantasma asustado: puntuacion duplicada y vuelve como ojos.
        game.score += game.ghostScore;
        game.popups.push( { x: g.x, y: g.y, text: '' + game.ghostScore, frames: 60 } );
        game.ghostScore *= 2;
        setGhostMode( g, 'eyes' );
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
}

window.createGame = createGame;
window.update = update;
window.DIRS = DIRS;
