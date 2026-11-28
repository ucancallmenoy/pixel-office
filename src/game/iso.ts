export const TILE_W = 64;
export const TILE_H = 32;
export const GAME_W = 970;
export const GAME_H = 630;
export const OX = 420;
export const OY = 150;

export const toScreen = (gx: number, gy: number) => ({
  x: ((gx - gy) * TILE_W) / 2 + OX,
  y: ((gx + gy) * TILE_H) / 2 + OY,
});

export const corner = (cx: number, cy: number) => ({
  x: ((cx - cy) * TILE_W) / 2 + OX,
  y: ((cx + cy) * TILE_H) / 2 + OY - TILE_H / 2,
});