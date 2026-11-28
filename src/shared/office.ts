export const COLS = 16;
export const ROWS = 12;
export const STEP_MS = 200;

export type Dir = "NE" | "SE" | "SW" | "NW";
export const DIR_VEC: Record<Dir, { dx: number; dy: number }> = {
  NE: { dx: 0, dy: -1 },
  SE: { dx: 1, dy: 0 },
  SW: { dx: 0, dy: 1 },
  NW: { dx: -1, dy: 0 },
};

export type FurnitureKind =
  | "desk" | "chair" | "shelf" | "sofa" | "cooler"
  | "coffee" | "plant" | "table" | "beanbag";

export interface FurnitureItem {
  kind: FurnitureKind;
  x: number;
  y: number;
  w: number;
  h: number;
  color: number;
}

const WOOD = 0xe0a96d;
const CHAIR = [0x5aa9e6, 0xff7b7b, 0x6fd3a0, 0xb58cf0, 0xffc857, 0x4dc9c9];

export const FURNITURE: FurnitureItem[] = [
  { kind: "desk", x: 3, y: 2, w: 2, h: 1, color: WOOD },
  { kind: "desk", x: 7, y: 2, w: 2, h: 1, color: WOOD },
  { kind: "desk", x: 11, y: 2, w: 2, h: 1, color: WOOD },
  { kind: "chair", x: 3, y: 3, w: 1, h: 1, color: CHAIR[0] },
  { kind: "chair", x: 7, y: 3, w: 1, h: 1, color: CHAIR[1] },
  { kind: "chair", x: 11, y: 3, w: 1, h: 1, color: CHAIR[2] },
  { kind: "desk", x: 3, y: 6, w: 2, h: 1, color: WOOD },
  { kind: "desk", x: 7, y: 6, w: 2, h: 1, color: WOOD },
  { kind: "desk", x: 11, y: 6, w: 2, h: 1, color: WOOD },
  { kind: "chair", x: 3, y: 7, w: 1, h: 1, color: CHAIR[3] },
  { kind: "chair", x: 7, y: 7, w: 1, h: 1, color: CHAIR[4] },
  { kind: "chair", x: 11, y: 7, w: 1, h: 1, color: CHAIR[5] },
  { kind: "shelf", x: 0, y: 2, w: 1, h: 3, color: 0xc98c5a },
  { kind: "shelf", x: 0, y: 7, w: 1, h: 2, color: 0xc98c5a },
  { kind: "cooler", x: 5, y: 0, w: 1, h: 1, color: 0xeaf2ff },
  { kind: "coffee", x: 6, y: 0, w: 1, h: 1, color: 0xd96459 },
  { kind: "sofa", x: 10, y: 0, w: 3, h: 1, color: 0x6fc2b0 },
  { kind: "table", x: 11, y: 9, w: 2, h: 2, color: 0xf1d4a6 },
  { kind: "beanbag", x: 10, y: 9, w: 1, h: 1, color: 0xffa94d },
  { kind: "beanbag", x: 13, y: 10, w: 1, h: 1, color: 0xb48cf0 },
  { kind: "plant", x: 0, y: 0, w: 1, h: 1, color: 0x5ccf7a },
  { kind: "plant", x: 15, y: 0, w: 1, h: 1, color: 0x5ccf7a },
  { kind: "plant", x: 0, y: 11, w: 1, h: 1, color: 0x5ccf7a },
  { kind: "plant", x: 15, y: 11, w: 1, h: 1, color: 0x5ccf7a },
];

const blocked = new Set<string>();
for (const f of FURNITURE)
  for (let dx = 0; dx < f.w; dx++)
    for (let dy = 0; dy < f.h; dy++) blocked.add(`${f.x + dx},${f.y + dy}`);

export function isWalkable(x: number, y: number): boolean {
  return (
    Number.isInteger(x) && Number.isInteger(y) &&
    x >= 0 && x < COLS && y >= 0 && y < ROWS &&
    !blocked.has(`${x},${y}`)
  );
}

export const SPAWNS = [
  { x: 6, y: 10 }, { x: 7, y: 10 }, { x: 8, y: 10 }, { x: 5, y: 10 },
  { x: 6, y: 11 }, { x: 7, y: 11 }, { x: 8, y: 11 }, { x: 9, y: 10 },
];