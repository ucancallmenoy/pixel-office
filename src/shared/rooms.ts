import type { Facing, FurnitureItem, FurnitureKind } from "./office";

export const ROOM_IDS = ["lounge", "office", "cafeteria"] as const;
export type RoomId = (typeof ROOM_IDS)[number];

/** A door: stepping on (x, y) moves you to room `to`, landing at `arrive` in that room. */
export interface Portal {
  x: number;
  y: number;
  to: RoomId;
  arrive: { x: number; y: number };
}
export interface WindowDef {
  wall: "back" | "left";
  from: number;
  to: number;
}
export type DecorKind = "whiteboard" | "clock" | "menu" | "frames" | "poster" | "neon";
export interface DecorDef {
  wall: "back" | "left";
  from: number;
  to: number;
  kind: DecorKind;
}
export interface RugDef {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  c: number;
}
export interface Theme {
  floor: "checker" | "plank" | "carpet";
  floorA: number;
  floorB: number;
  backA: number;
  backB: number;
  leftA: number;
  leftB: number;
  trim: number;
  slabL: number;
  slabR: number;
  wainscot?: number; // lower wall paneling / tiles
}

export interface RoomDef {
  id: RoomId;
  name: string;
  description: string;
  accent: number;
  capacity: number;
  cols: number;
  rows: number;
  theme: Theme;
  rugs?: RugDef[];
  windows: WindowDef[];
  decor: DecorDef[];
  furniture: FurnitureItem[];
  portals: Portal[];
  spawns: { x: number; y: number }[];
}

export const cssColor = (c: number) => `#${c.toString(16).padStart(6, "0")}`;

const item = (
  kind: FurnitureKind, x: number, y: number, w: number, h: number, color: number, face?: Facing,
): FurnitureItem => ({ kind, x, y, w, h, color, face });

const WOOD = 0xe0b27a;
const PLANT = 0x5ccf7a;
const CHAIR = [0x39404f, 0x3b5b8c, 0x2f6f6a, 0x7a3b4b];

// ───────────────────────────── OFFICE ─────────────────────────────
const office: RoomDef = {
  id: "office",
  name: "Office",
  description: "Cubicles, a meeting room and a front desk.",
  accent: 0x5aa9e6,
  capacity: 24,
  cols: 16,
  rows: 12,
  theme: {
    floor: "carpet",
    floorA: 0xa9b8d0, floorB: 0x9fafc8,
    backA: 0xeef1f6, backB: 0xe6ebf2,
    leftA: 0xdde3ec, leftB: 0xd5dce7,
    trim: 0xffffff, slabL: 0x6d7a93, slabR: 0x56627f,
  },
  rugs: [{ x0: 9, y0: 6, x1: 15, y1: 10, c: 0x6f7fa6 }],
  windows: [
    { wall: "back", from: 4.5, to: 7.0 },
    { wall: "back", from: 9.8, to: 12.6 },
    { wall: "left", from: 9.4, to: 11.0 },
  ],
  decor: [
    { wall: "back", from: 1.0, to: 3.8, kind: "whiteboard" },
    { wall: "back", from: 13.3, to: 14.0, kind: "clock" },
    { wall: "left", from: 6.4, to: 7.8, kind: "poster" },
  ],
  furniture: [
    // workstations (two pods) with swivel chairs facing the desks
    item("desk", 2, 2, 2, 1, WOOD), item("desk", 4, 2, 2, 1, WOOD),
    item("desk", 10, 2, 2, 1, WOOD), item("desk", 12, 2, 2, 1, WOOD),
    item("desk", 2, 6, 2, 1, WOOD), item("desk", 4, 6, 2, 1, WOOD),
    item("officechair", 3, 3, 1, 1, CHAIR[0], "N"), item("officechair", 5, 3, 1, 1, CHAIR[1], "N"),
    item("officechair", 11, 3, 1, 1, CHAIR[2], "N"), item("officechair", 13, 3, 1, 1, CHAIR[0], "N"),
    item("officechair", 3, 7, 1, 1, CHAIR[3], "N"), item("officechair", 5, 7, 1, 1, CHAIR[1], "N"),
    // meeting room
    item("conference", 10, 7, 4, 2, 0xc79a6b),
    item("officechair", 11, 6, 1, 1, CHAIR[0], "S"), item("officechair", 12, 6, 1, 1, CHAIR[1], "S"),
    item("officechair", 11, 9, 1, 1, CHAIR[2], "N"), item("officechair", 12, 9, 1, 1, CHAIR[3], "N"),
    item("officechair", 9, 7, 1, 1, CHAIR[0], "E"), item("officechair", 14, 8, 1, 1, CHAIR[1], "W"),
    // reception
    item("reception", 1, 9, 3, 1, 0xd9b384),
    item("officechair", 2, 8, 1, 1, CHAIR[2], "S"),
    // storage + printing
    item("cabinet", 1, 0, 1, 1, 0xaab4c4), item("cabinet", 2, 0, 1, 1, 0xaab4c4),
    item("printer", 4, 0, 1, 1, 0xe9edf2),
    item("cabinet", 0, 7, 1, 1, 0xaab4c4), item("cabinet", 0, 8, 1, 1, 0xaab4c4),
    item("shelf", 0, 2, 1, 2, 0xc98c5a),
    // pantry corner
    item("cooler", 11, 0, 1, 1, 0xeaf2ff), item("coffee", 12, 0, 1, 1, 0xd96459),
    // plants
    item("plant", 6, 0, 1, 1, PLANT),
    item("plant", 0, 0, 1, 1, PLANT), item("plant", 15, 0, 1, 1, PLANT),
    item("plant", 0, 11, 1, 1, PLANT), item("plant", 15, 11, 1, 1, PLANT),
  ],
  portals: [
    { x: 0, y: 5, to: "lounge", arrive: { x: 6, y: 1 } },
    { x: 8, y: 0, to: "cafeteria", arrive: { x: 1, y: 5 } },
  ],
  spawns: [
    { x: 6, y: 10 }, { x: 7, y: 10 }, { x: 8, y: 10 }, { x: 5, y: 10 },
    { x: 6, y: 11 }, { x: 7, y: 11 }, { x: 8, y: 11 }, { x: 9, y: 10 },
  ],
};

// ───────────────────────────── LOUNGE ─────────────────────────────
const lounge: RoomDef = {
  id: "lounge",
  name: "Lounge",
  description: "Sofas, a big TV and a pool table.",
  accent: 0xb58cf0,
  capacity: 20,
  cols: 14,
  rows: 11,
  theme: {
    floor: "plank",
    floorA: 0xd9a066, floorB: 0xd9a066,
    backA: 0xf3dfc1, backB: 0xeed6b4,
    leftA: 0xe6cca6, leftB: 0xe0c49c,
    trim: 0xfff4e0, slabL: 0x9c6b43, slabR: 0x7e5535,
    wainscot: 0x3f7f86,
  },
  rugs: [
    { x0: 6, y0: 1, x1: 13, y1: 6, c: 0x3f9d99 },
    { x0: 4, y0: 6, x1: 9, y1: 10, c: 0x9b6fc2 },
  ],
  windows: [
    { wall: "back", from: 1.2, to: 3.8 },
    { wall: "back", from: 7.4, to: 8.8 },
    { wall: "left", from: 6.3, to: 8.7 },
  ],
  decor: [
    { wall: "back", from: 9.2, to: 11.8, kind: "neon" },
    { wall: "back", from: 4.2, to: 5.8, kind: "frames" },
  ],
  furniture: [
    // TV corner
    item("tv", 9, 0, 3, 1, 0xc98c5a),
    item("coffeetable", 10, 2, 2, 1, 0xe0b27a),
    item("sofa", 9, 4, 3, 1, 0x4fb5a5, "N"),       // faces the TV
    item("armchair", 7, 2, 1, 1, 0xef7f6b, "E"),
    item("armchair", 12, 2, 1, 1, 0xef7f6b, "W"),
    // back-wall sofa and left-wall sofa
    item("sofa", 1, 0, 3, 1, 0xf2b94b, "S"),
    item("sofa", 0, 6, 1, 3, 0xd96c4a, "E"),
    item("lamp", 4, 0, 1, 1, 0x4a4f63), item("lamp", 12, 0, 1, 1, 0x4a4f63), item("lamp", 0, 5, 1, 1, 0x4a4f63),
    item("shelf", 0, 1, 1, 2, 0xb9855a),
    // games
    item("pooltable", 5, 7, 3, 2, 0x6b3f26),
    item("beanbag", 10, 7, 1, 1, 0xffa94d), item("beanbag", 12, 8, 1, 1, 0x5aa9e6),
    // plants
    item("plant", 0, 0, 1, 1, PLANT), item("plant", 13, 0, 1, 1, PLANT),
    item("plant", 0, 10, 1, 1, PLANT), item("plant", 13, 10, 1, 1, PLANT),
  ],
  portals: [
    { x: 6, y: 0, to: "office", arrive: { x: 1, y: 5 } },
    { x: 0, y: 4, to: "cafeteria", arrive: { x: 7, y: 1 } },
  ],
  spawns: [
    { x: 4, y: 9 }, { x: 5, y: 9 }, { x: 6, y: 9 }, { x: 7, y: 9 },
    { x: 3, y: 9 }, { x: 6, y: 10 }, { x: 8, y: 10 }, { x: 9, y: 10 },
  ],
};

// ───────────────────────────── CAFETERIA ─────────────────────────────
const dining = [4, 8].flatMap((y) =>
  [2, 6, 10].flatMap((x) => [
    item("bench", x, y - 1, 3, 1, 0xc98c5a),
    item("ctable", x, y, 3, 1, 0xf5efe0),
    item("bench", x, y + 1, 3, 1, 0xc98c5a),
  ]),
);

const cafeteria: RoomDef = {
  id: "cafeteria",
  name: "Cafeteria",
  description: "A serving line, vending machines and long tables.",
  accent: 0xffa94d,
  capacity: 20,
  cols: 16,
  rows: 11,
  theme: {
    floor: "checker",
    floorA: 0xfff0cc, floorB: 0xf3cf8f,
    backA: 0xcfeee0, backB: 0xc4e8d6,
    leftA: 0xbde3d0, leftB: 0xb2dcc6,
    trim: 0xffffff, slabL: 0xc98f55, slabR: 0xa87340,
    wainscot: 0xf6f6ee,
  },
  rugs: [{ x0: 1, y0: 1, x1: 6, y1: 2, c: 0xf08a5d }],
  windows: [
    { wall: "back", from: 11.2, to: 12.8 },
    { wall: "left", from: 1.0, to: 3.0 },
    { wall: "left", from: 7.0, to: 9.0 },
  ],
  decor: [
    { wall: "back", from: 1.0, to: 5.0, kind: "menu" },
    { wall: "back", from: 8.15, to: 8.85, kind: "clock" },
  ],
  furniture: [
    item("servery", 1, 0, 5, 1, 0xaeb9c6),
    item("cashier", 6, 0, 1, 1, 0xd9b384),
    item("vending", 9, 0, 1, 1, 0xe85d5d), item("vending", 10, 0, 1, 1, 0x4f8fe0),
    item("counter", 11, 0, 2, 1, 0xf2b872),
    item("coffee", 13, 0, 1, 1, 0xd96459), item("cooler", 14, 0, 1, 1, 0xeaf2ff),
    ...dining,
    item("plant", 0, 0, 1, 1, PLANT), item("plant", 15, 0, 1, 1, PLANT),
    item("plant", 0, 10, 1, 1, PLANT), item("plant", 15, 10, 1, 1, PLANT),
  ],
  portals: [
    { x: 0, y: 5, to: "office", arrive: { x: 8, y: 1 } },
    { x: 7, y: 0, to: "lounge", arrive: { x: 1, y: 4 } },
  ],
  spawns: [
    { x: 4, y: 10 }, { x: 5, y: 10 }, { x: 6, y: 10 }, { x: 7, y: 10 },
    { x: 8, y: 10 }, { x: 9, y: 10 }, { x: 10, y: 10 }, { x: 11, y: 10 },
  ],
};

export const ROOMS: Record<RoomId, RoomDef> = { lounge, office, cafeteria };

const blockedCache = new Map<RoomId, Set<string>>();
function blocked(room: RoomDef): Set<string> {
  let set = blockedCache.get(room.id);
  if (!set) {
    set = new Set<string>();
    for (const f of room.furniture)
      for (let dx = 0; dx < f.w; dx++)
        for (let dy = 0; dy < f.h; dy++) set.add(`${f.x + dx},${f.y + dy}`);
    blockedCache.set(room.id, set);
  }
  return set;
}

export function isWalkable(room: RoomDef, x: number, y: number): boolean {
  return (
    Number.isInteger(x) && Number.isInteger(y) &&
    x >= 0 && x < room.cols && y >= 0 && y < room.rows &&
    !blocked(room).has(`${x},${y}`)
  );
}

export function portalAt(room: RoomDef, x: number, y: number): Portal | undefined {
  return room.portals.find((p) => p.x === x && p.y === y);
}

// Fail fast if a room definition is broken (arrival tile blocked, door inside furniture, ...).
for (const room of Object.values(ROOMS)) {
  for (const p of room.portals) {
    const target = ROOMS[p.to];
    if (!isWalkable(room, p.x, p.y)) throw new Error(`${room.id}: door at ${p.x},${p.y} is blocked`);
    if (!isWalkable(target, p.arrive.x, p.arrive.y))
      throw new Error(`${room.id}: arrival ${p.arrive.x},${p.arrive.y} in ${target.id} is blocked`);
  }
  for (const s of room.spawns)
    if (!isWalkable(room, s.x, s.y)) throw new Error(`${room.id}: spawn ${s.x},${s.y} is blocked`);
  for (const f of room.furniture)
    if (f.x < 0 || f.y < 0 || f.x + f.w > room.cols || f.y + f.h > room.rows)
      throw new Error(`${room.id}: ${f.kind} at ${f.x},${f.y} is outside the room`);
}