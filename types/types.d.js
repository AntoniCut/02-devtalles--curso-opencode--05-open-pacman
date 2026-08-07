/*
    *  -----------------------------------------------  *
    *  -----  types.d.js  --  /types/types.d.js  -----  *
    *  -----------------------------------------------  *
*/

// Tipos de dominio del juego Pac-Man (solo JSDoc, no muta runtime).
// Se referencian desde los .js de src/js con /// <reference>.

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
