export const STEP_MS = 200; // time to walk one tile

export type Dir = "NE" | "SE" | "SW" | "NW";
export const DIR_VEC: Record<Dir, { dx: number; dy: number }> = {
  NE: { dx: 0, dy: -1 }, // W / up arrow
  SE: { dx: 1, dy: 0 },  // D / right arrow
  SW: { dx: 0, dy: 1 },  // S / down arrow
  NW: { dx: -1, dy: 0 }, // A / left arrow
};

export type FurnitureKind =
  // office
  | "desk" | "officechair" | "conference" | "reception" | "cabinet" | "printer"
  // lounge
  | "sofa" | "armchair" | "coffeetable" | "tv" | "pooltable" | "lamp" | "beanbag"
  // cafeteria
  | "servery" | "cashier" | "bench" | "ctable" | "counter" | "vending"
  // shared
  | "shelf" | "cooler" | "coffee" | "plant";

/** Grid direction a piece faces: N = toward y-1, S = toward y+1, E = toward x+1, W = toward x-1. */
export type Facing = "N" | "E" | "S" | "W";

export interface FurnitureItem {
  kind: FurnitureKind;
  x: number;
  y: number;
  w: number; // footprint in grid tiles (x direction)
  h: number; // footprint in grid tiles (y direction)
  color: number;
  face?: Facing; // only used by sofas, armchairs and office chairs
}