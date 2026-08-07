/*
    *  ----------------------------------------------  *
    *  -----  global.d.ts  --  /types/global.d.ts  -----  *
    *  ----------------------------------------------  *
*/

// API global del juego expuesta en window.* (maze.js, game.js, render.js).
// Sin import/export: se fusiona con la interfaz Window del navegador.

/// <reference path="./types.d.js" />

interface Window {
    MAZE: number[][];
    TUNNEL_ROW: number;
    PACMAN_START: { x: number, y: number };
    GHOST_STARTS: Array<{
        x: number,
        y: number,
        kind: 'hunter' | 'ambusher' | 'shy' | 'random',
        releaseDelay: number,
    }>;
    PEN: { xMin: number, xMax: number, yMin: number, yMax: number };
    PEN_DOOR: Array<{ x: number, y: number }>;
    DIRS: Record<string, { x: number, y: number }>;
    OPPOSITE: Record<string, string>;
    createGame: () => Game;
    update: (game: Game) => void;
    draw: (ctx: CanvasRenderingContext2D, game: Game, frame: number) => void;
}
