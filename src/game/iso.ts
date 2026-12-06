export const TILE_W = 64;
export const TILE_H = 32;
export const GAME_W = 970;
export const GAME_H = 630;
export const WALL_H = 110;
export const SLAB = 10;

let ox = 420;
let oy = 157;

/** Center the room in the canvas. Call before drawing a room. */
export function setRoomView(cols: number, rows: number) {
  ox = Math.round((rows * TILE_W) / 2 + (GAME_W - ((cols + rows) * TILE_W) / 2) / 2);
  const total = WALL_H + ((cols + rows) * TILE_H) / 2 + SLAB;
  oy = Math.round((GAME_H - total) / 2 + WALL_H + TILE_H / 2);
}

/** Center of a tile. */
export const toScreen = (gx: number, gy: number) => ({
  x: ((gx - gy) * TILE_W) / 2 + ox,
  y: ((gx + gy) * TILE_H) / 2 + oy,
});

/** Top vertex of tile (cx, cy). Corners are shared between tiles. */
export const corner = (cx: number, cy: number) => ({
  x: ((cx - cy) * TILE_W) / 2 + ox,
  y: ((cx + cy) * TILE_H) / 2 + oy - TILE_H / 2,
});