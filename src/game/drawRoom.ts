import type Phaser from "phaser";
import type { Facing, FurnitureItem } from "@/shared/office";
import { ROOMS, type DecorDef, type RoomDef } from "@/shared/rooms";
import { OUTLINE } from "@/shared/characters";
import { SLAB, WALL_H, corner, toScreen } from "./iso";

type P = { x: number; y: number };
type G = Phaser.GameObjects.Graphics;

const LINE = 2;
const DOOR_COLOR = 0xb5764a; // same wood door in every room
const MAT_COLOR = 0xc9ad84; // same floor mat in every room

function shade(c: number, f: number) {
  const r = Math.min(255, Math.round(((c >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((c >> 8) & 255) * f));
  const b = Math.min(255, Math.round((c & 255) * f));
  return (r << 16) | (g << 8) | b;
}

const lerp = (a: P, b: P, t: number): P => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const up = (p: P, z: number): P => ({ x: p.x, y: p.y - z });

function path(g: G, pts: P[], closed = true) {
  g.beginPath();
  g.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
  if (closed) g.closePath();
}

function fill(g: G, color: number, pts: P[]) {
  g.fillStyle(color, 1);
  path(g, pts);
  g.fillPath();
}

function stroke(g: G, pts: P[], w: number, color: number, alpha = 1, closed = true) {
  g.lineStyle(w, color, alpha);
  path(g, pts, closed);
  g.strokePath();
}

/** Filled polygon with the same black outline the characters have. */
function poly(g: G, color: number, pts: P[], line = true) {
  fill(g, color, pts);
  if (line) stroke(g, pts, LINE, OUTLINE);
}

/** Vertical rectangle on an edge a->b, between t0..t1 along it and z0..z1 in height. */
function panel(g: G, color: number, a: P, b: P, t0: number, t1: number, z0: number, z1: number, line = true) {
  const p0 = lerp(a, b, t0);
  const p1 = lerp(a, b, t1);
  poly(g, color, [up(p0, z0), up(p1, z0), up(p1, z1), up(p0, z1)], line);
}

/** Isometric box between grid coordinates (x0,y0)-(x1,y1), from height z0 to z1. */
function box(g: G, x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, color: number) {
  const A = corner(x0, y0), B = corner(x1, y0), C = corner(x1, y1), D = corner(x0, y1);
  poly(g, shade(color, 0.82), [up(D, z0), up(C, z0), up(C, z1), up(D, z1)]);
  poly(g, shade(color, 0.64), [up(C, z0), up(B, z0), up(B, z1), up(C, z1)]);
  poly(g, shade(color, 1.1), [up(A, z1), up(B, z1), up(C, z1), up(D, z1)]);
  stroke(g, [up(D, z1), up(C, z1), up(B, z1)], 1, 0xffffff, 0.45, false); // cute highlight
}

// ───────────── oriented furniture: describe a piece in its own frame, then rotate ─────────────
interface Part {
  x0: number; y0: number; x1: number; y1: number; z0: number; z1: number; c: number;
}

/**
 * Local frame: u runs along the piece's length, v runs from its back (v = 0) to its front.
 * Parts are sorted back-to-front before drawing, so every facing draws correctly.
 */
function frame(f: FurnitureItem) {
  const face: Facing = f.face ?? "S";
  const alongX = face === "S" || face === "N";
  const L = alongX ? f.w : f.h;
  const D = alongX ? f.h : f.w;
  const parts: Part[] = [];
  const add = (u0: number, v0: number, u1: number, v1: number, z0: number, z1: number, c: number) => {
    let x0: number, x1: number, y0: number, y1: number;
    switch (face) {
      case "S": x0 = f.x + u0; x1 = f.x + u1; y0 = f.y + v0; y1 = f.y + v1; break;
      case "N": x0 = f.x + u0; x1 = f.x + u1; y0 = f.y + D - v1; y1 = f.y + D - v0; break;
      case "E": x0 = f.x + v0; x1 = f.x + v1; y0 = f.y + u0; y1 = f.y + u1; break;
      default: x0 = f.x + D - v1; x1 = f.x + D - v0; y0 = f.y + u0; y1 = f.y + u1; break; // W
    }
    parts.push({ x0, y0, x1, y1, z0, z1, c });
  };
  const flush = (g: G) => {
    parts.sort((a, b) => a.z0 - b.z0 || a.x0 + a.y0 + a.x1 + a.y1 - (b.x0 + b.y0 + b.x1 + b.y1));
    for (const p of parts) box(g, p.x0, p.y0, p.x1, p.y1, p.z0, p.z1, p.c);
  };
  return { L, D, add, flush };
}

/** Sofas and armchairs: frame, arms, back cushion, separate seat cushions, throw pillows. */
function drawSofa(g: G, f: FurnitureItem) {
  const { L, D, add, flush } = frame(f);
  const c = f.color;
  const arm = 0.24;
  const back = 0.36;
  for (const [u, v] of [[0.08, 0.08], [L - 0.2, 0.08], [0.08, D - 0.2], [L - 0.2, D - 0.2]])
    add(u, v, u + 0.12, v + 0.12, 0, 3, 0x5a4033); // wooden feet
  add(0, 0, L, D, 3, 10, shade(c, 0.78)); // frame
  add(0, 0, arm, D, 10, 23, shade(c, 0.95)); // arms
  add(L - arm, 0, L, D, 10, 23, shade(c, 0.95));
  add(arm, 0, L - arm, back, 10, 31, shade(c, 0.9)); // back cushion
  const n = Math.max(1, Math.round((L - 2 * arm) / 0.95));
  const sw = (L - 2 * arm) / n;
  for (let i = 0; i < n; i++)
    add(arm + i * sw + 0.02, back, arm + (i + 1) * sw - 0.02, D, 10, 15, shade(c, 1.12)); // seat cushions
  const pillow = [0xffd166, 0xff8fab, 0xbfe9ff, 0xffffff][(f.x + f.y) % 4];
  add(arm + 0.04, back, arm + 0.34, back + 0.24, 15, 25, pillow);
  if (L > 1.6) add(L - arm - 0.34, back, L - arm - 0.04, back + 0.24, 15, 25, shade(pillow, 0.9));
  flush(g);
}

/** Swivel office chair: star base, gas-lift stem, seat, mesh back and armrests. */
function drawOfficeChair(g: G, f: FurnitureItem) {
  const { add, flush } = frame(f);
  const dark = 0x2b2f3a;
  add(0.1, 0.42, 0.9, 0.58, 0, 2, dark); // star base
  add(0.42, 0.1, 0.58, 0.9, 0, 2, dark);
  add(0.43, 0.43, 0.57, 0.57, 2, 9, 0x7a8294); // stem
  add(0.15, 0.15, 0.85, 0.85, 9, 13, f.color); // seat
  add(0.17, 0.02, 0.83, 0.16, 13, 32, shade(f.color, 0.9)); // back
  add(0.08, 0.22, 0.17, 0.72, 13, 19, dark); // armrests
  add(0.83, 0.22, 0.92, 0.72, 13, 19, dark);
  flush(g);
}

/** Monitor standing on a surface at height z, screen facing +y (or showing its back). */
function monitor(g: G, x0: number, x1: number, y: number, z: number, back = false) {
  const dark = 0x3a4052;
  box(g, x0 + (x1 - x0) * 0.4, y + 0.05, x0 + (x1 - x0) * 0.6, y + 0.17, z, z + 4, dark); // stand
  box(g, x0, y + 0.02, x1, y + 0.14, z + 4, z + 18, dark); // body
  if (!back) {
    const a = corner(x0, y + 0.14), b = corner(x1, y + 0.14);
    panel(g, 0x9fe3ff, a, b, 0.08, 0.92, z + 6, z + 16, false);
    panel(g, 0xdff6ff, a, b, 0.15, 0.45, z + 11, z + 15, false);
  }
}

function drawFurniture(g: G, f: FurnitureItem) {
  const { x, y, w, h, color } = f;
  switch (f.kind) {
    // ─────────── office ───────────
    case "desk": {
      const fabric = 0x86a1c4;
      box(g, x, y, x + w, y + 0.1, 0, 40, fabric); // back partition
      box(g, x, y + 0.1, x + 0.1, y + h, 0, 40, fabric); // west partition
      box(g, x + 0.25, y + h - 0.2, x + 0.4, y + h - 0.05, 0, 17, 0x56627f); // leg
      box(g, x + w - 0.8, y + 0.15, x + w - 0.1, y + h - 0.05, 0, 17, shade(color, 0.8)); // drawer unit
      const a = corner(x + w - 0.8, y + h - 0.05), b = corner(x + w - 0.1, y + h - 0.05);
      panel(g, shade(color, 0.7), a, b, 0.08, 0.92, 2, 7);
      panel(g, shade(color, 0.7), a, b, 0.08, 0.92, 9, 14);
      box(g, x + 0.1, y + 0.1, x + w - 0.1, y + h, 17, 20, color); // desk top
      monitor(g, x + 0.2, x + 0.9, y + 0.12, 20);
      monitor(g, x + 1.0, x + 1.7, y + 0.12, 20);
      box(g, x + 0.55, y + 0.5, x + 1.35, y + 0.8, 20, 21.5, 0xf4f4f4); // keyboard
      box(g, x + 1.45, y + 0.55, x + 1.6, y + 0.75, 20, 21.5, 0xdde1e8); // mouse
      box(g, x + 0.2, y + 0.55, x + 0.38, y + 0.73, 20, 26, 0xff9aa2); // mug
      box(g, x + w - 0.1, y + 0.1, x + w, y + h, 0, 40, fabric); // east partition
      break;
    }
    case "officechair":
      drawOfficeChair(g, f);
      break;
    case "conference": {
      const metal = 0x4a4f63;
      box(g, x + 0.7, y + 0.35, x + 1.2, y + h - 0.35, 0, 15, metal);
      box(g, x + w - 1.2, y + 0.35, x + w - 0.7, y + h - 0.35, 0, 15, metal);
      box(g, x, y, x + w, y + h, 15, 18, color);
      box(g, x + 0.15, y + 0.15, x + w - 0.15, y + h - 0.15, 18, 18.6, shade(color, 1.12));
      for (const [lx, ly] of [[0.6, 0.35], [w - 1.2, 0.35], [0.6, h - 0.95], [w - 1.2, h - 0.95]])
        box(g, x + lx, y + ly, x + lx + 0.55, y + ly + 0.4, 18.6, 19.8, 0xdfe6ee); // laptops
      box(g, x + w / 2 - 0.2, y + h / 2 - 0.2, x + w / 2 + 0.2, y + h / 2 + 0.2, 18.6, 21, 0x2b2f45); // speakerphone
      break;
    }
    case "reception": {
      box(g, x, y, x + w, y + h, 0, 22, color);
      const a = corner(x, y + h), b = corner(x + w, y + h);
      panel(g, shade(color, 0.7), a, b, 0.05, 0.95, 4, 18);
      panel(g, 0x5aa9e6, a, b, 0.12, 0.88, 6, 16, false); // logo band
      panel(g, 0xffd166, a, b, 0.42, 0.58, 8, 14, false); // logo badge
      monitor(g, x + 0.5, x + 1.1, y + 0.1, 22, true); // back of the receptionist's monitor
      box(g, x + w - 0.7, y + 0.2, x + w - 0.4, y + 0.5, 22, 25, 0x2b2f45); // phone
      box(g, x, y + h - 0.4, x + w, y + h, 22, 26, shade(color, 1.15)); // visitor ledge
      box(g, x + 1.7, y + h - 0.3, x + 1.9, y + h - 0.1, 26, 29, 0xffd166); // bell
      break;
    }
    case "cabinet": {
      box(g, x + 0.15, y + 0.15, x + 0.85, y + 0.85, 0, 46, color);
      const a = corner(x + 0.15, y + 0.85), b = corner(x + 0.85, y + 0.85);
      [[3, 14], [17, 28], [31, 42]].forEach(([lo, hi]) => {
        panel(g, shade(color, 0.88), a, b, 0.08, 0.92, lo, hi);
        panel(g, 0x2b2f45, a, b, 0.38, 0.62, (lo + hi) / 2 - 1, (lo + hi) / 2 + 1, false);
      });
      break;
    }
    case "printer": {
      box(g, x + 0.1, y + 0.15, x + 0.9, y + 0.85, 0, 30, color);
      box(g, x + 0.1, y + 0.15, x + 0.9, y + 0.85, 30, 34, 0xcfd6e0);
      box(g, x + 0.55, y + 0.2, x + 0.85, y + 0.45, 34, 37, 0x2b2f45); // control panel
      box(g, x + 0.2, y + 0.25, x + 0.45, y + 0.55, 34, 36, 0xffffff); // paper stack
      const a = corner(x + 0.1, y + 0.85), b = corner(x + 0.9, y + 0.85);
      panel(g, 0xbcc6d4, a, b, 0.08, 0.92, 3, 12);
      panel(g, 0x7fd1ff, a, b, 0.6, 0.85, 20, 26, false); // display
      break;
    }

    // ─────────── lounge ───────────
    case "sofa":
    case "armchair":
      drawSofa(g, f);
      break;
    case "coffeetable": {
      for (const [lx, ly] of [[0.1, 0.1], [w - 0.25, 0.1], [0.1, h - 0.25], [w - 0.25, h - 0.25]])
        box(g, x + lx, y + ly, x + lx + 0.15, y + ly + 0.15, 0, 9, 0x7a5a3a);
      box(g, x + 0.2, y + 0.2, x + w - 0.2, y + h - 0.2, 4, 5, shade(color, 0.8)); // lower shelf
      box(g, x, y, x + w, y + h, 9, 12, color);
      box(g, x + 0.25, y + 0.3, x + 0.55, y + 0.6, 12, 13, 0xff8fab); // magazine
      box(g, x + w - 0.7, y + 0.3, x + w - 0.45, y + 0.55, 12, 18, 0xfff3d6); // vase
      break;
    }
    case "tv": {
      box(g, x + 0.1, y + 0.15, x + w - 0.1, y + 0.85, 0, 14, color); // media console
      const c0 = corner(x + 0.1, y + 0.85), c1 = corner(x + w - 0.1, y + 0.85);
      panel(g, shade(color, 0.7), c0, c1, 0.04, 0.48, 3, 12, false);
      panel(g, shade(color, 0.7), c0, c1, 0.52, 0.96, 3, 12, false);
      box(g, x + w / 2 - 0.25, y + 0.35, x + w / 2 + 0.25, y + 0.55, 14, 18, 0x2b2f45); // TV foot
      box(g, x + 0.25, y + 0.38, x + w - 0.25, y + 0.5, 18, 48, 0x2b2f45); // TV body
      const a = corner(x + 0.25, y + 0.5), b = corner(x + w - 0.25, y + 0.5);
      panel(g, 0x3b82f6, a, b, 0.04, 0.96, 21, 45, false);
      panel(g, 0x93c5fd, a, b, 0.08, 0.42, 33, 43, false);
      panel(g, 0xfbbf24, a, b, 0.62, 0.8, 24, 32, false);
      break;
    }
    case "pooltable": {
      const wood = 0x6b3f26;
      const rim = shade(wood, 1.1);
      for (const [lx, ly] of [[0.15, 0.15], [w - 0.4, 0.15], [0.15, h - 0.4], [w - 0.4, h - 0.4]])
        box(g, x + lx, y + ly, x + lx + 0.25, y + ly + 0.25, 0, 10, wood);
      box(g, x, y, x + w, y + h, 10, 16, wood);
      box(g, x, y, x + w, y + 0.2, 16, 20, rim); // far rims first
      box(g, x, y + 0.2, x + 0.2, y + h, 16, 20, rim);
      box(g, x + 0.2, y + 0.2, x + w - 0.2, y + h - 0.2, 16, 17, 0x2fa36b); // felt
      for (const [bx, by, bc] of [[0.9, 0.7, 0xffffff], [1.6, 0.6, 0xe0455a], [1.8, 1.0, 0xffd23f], [1.4, 1.1, 0x2f6fdb], [2.1, 0.85, 0x2b2f45]] as const)
        box(g, x + bx, y + by, x + bx + 0.12, y + by + 0.12, 17, 19, bc); // balls
      box(g, x + 0.2, y + h - 0.2, x + w, y + h, 16, 20, rim); // near rims last
      box(g, x + w - 0.2, y + 0.2, x + w, y + h - 0.2, 16, 20, rim);
      break;
    }
    case "lamp": {
      box(g, x + 0.35, y + 0.35, x + 0.65, y + 0.65, 0, 3, color);
      box(g, x + 0.46, y + 0.46, x + 0.54, y + 0.54, 3, 50, color);
      box(g, x + 0.28, y + 0.28, x + 0.72, y + 0.72, 46, 60, 0xfff0b3);
      break;
    }
    case "beanbag": {
      box(g, x + 0.1, y + 0.1, x + 0.9, y + 0.9, 0, 12, color);
      box(g, x + 0.22, y + 0.22, x + 0.78, y + 0.78, 12, 17, shade(color, 1.05));
      break;
    }

    // ─────────── cafeteria ───────────
    case "servery": {
      const steel = 0xcdd6e0;
      const food = [0xffd166, 0x7ddb8a, 0xff7b7b, 0xfff3d6, 0xffa94d, 0xb58cf0];
      box(g, x, y, x + w, y + h, 0, 22, color);
      const a = corner(x, y + h), b = corner(x + w, y + h);
      for (let i = 0; i < w; i++) panel(g, shade(color, 0.78), a, b, (i + 0.08) / w, (i + 0.92) / w, 3, 18);
      for (let i = 0; i < w; i++) {
        box(g, x + i + 0.1, y + 0.12, x + i + 0.9, y + 0.72, 22, 24, steel); // steel pan
        box(g, x + i + 0.2, y + 0.22, x + i + 0.8, y + 0.62, 24, 27, food[i % food.length]);
      }
      box(g, x + 0.05, y + 0.3, x + w - 0.05, y + 0.5, 46, 49, 0x8d99ae); // heat lamp bar
      box(g, x + 0.05, y + 0.78, x + 0.15, y + 0.9, 22, 46, steel); // guard posts
      box(g, x + w - 0.15, y + 0.78, x + w - 0.05, y + 0.9, 22, 46, steel);
      panel(g, 0xdff4ff, corner(x, y + 0.9), corner(x + w, y + 0.9), 0.01, 0.99, 34, 46, false); // sneeze guard
      break;
    }
    case "cashier": {
      box(g, x + 0.05, y + 0.1, x + 0.95, y + 0.9, 0, 22, color);
      box(g, x + 0.2, y + 0.25, x + 0.8, y + 0.7, 22, 28, 0x2b2f45);
      box(g, x + 0.25, y + 0.3, x + 0.75, y + 0.4, 28, 38, 0x2b2f45);
      panel(g, 0x9be3c3, corner(x + 0.25, y + 0.4), corner(x + 0.75, y + 0.4), 0.1, 0.9, 30, 36, false);
      box(g, x + 0.7, y + 0.6, x + 0.85, y + 0.8, 22, 27, 0xcdeeff); // tip jar
      break;
    }
    case "bench": {
      const leg = 0x7a5a3a;
      box(g, x + 0.15, y + 0.2, x + 0.3, y + h - 0.2, 0, 9, leg);
      box(g, x + w - 0.3, y + 0.2, x + w - 0.15, y + h - 0.2, 0, 9, leg);
      box(g, x + 0.05, y + 0.1, x + w - 0.05, y + h - 0.1, 9, 13, color);
      break;
    }
    case "ctable": {
      const leg = 0x7a7f8f;
      box(g, x + 0.15, y + 0.2, x + 0.3, y + h - 0.2, 0, 14, leg);
      box(g, x + w - 0.3, y + 0.2, x + w - 0.15, y + h - 0.2, 0, 14, leg);
      box(g, x, y + 0.05, x + w, y + h - 0.05, 14, 17, color);
      for (let i = 0; i < w; i++) {
        const k = (f.x * 7 + f.y * 3 + i) % 3;
        if (k === 0) {
          box(g, x + i + 0.15, y + 0.2, x + i + 0.85, y + 0.8, 17, 18, 0xff9a62); // tray
          box(g, x + i + 0.3, y + 0.3, x + i + 0.6, y + 0.6, 18, 19.2, 0xffffff); // plate
          box(g, x + i + 0.62, y + 0.3, x + i + 0.78, y + 0.46, 18, 24, 0x7fd1ff); // cup
        } else if (k === 1) {
          box(g, x + i + 0.3, y + 0.3, x + i + 0.5, y + 0.5, 17, 22, 0xffd166); // juice
        } else {
          box(g, x + i + 0.4, y + 0.4, x + i + 0.6, y + 0.6, 17, 21, 0xcfd6e0); // napkins
        }
      }
      break;
    }
    case "counter": {
      box(g, x, y, x + w, y + h, 0, 22, color);
      const a = corner(x, y + h), b = corner(x + w, y + h);
      for (let i = 0; i < w; i++) panel(g, shade(color, 0.7), a, b, (i + 0.1) / w, (i + 0.9) / w, 3, 18, false);
      const food = [0xff9aa2, 0xffd166, 0x9be3c3, 0xb58cf0];
      for (let i = 0; i < w; i++) box(g, x + i + 0.25, y + 0.3, x + i + 0.7, y + 0.7, 22, 29, food[i % food.length]);
      break;
    }
    case "vending": {
      box(g, x + 0.1, y + 0.1, x + 0.9, y + 0.9, 0, 56, color);
      const a = corner(x + 0.1, y + 0.9), b = corner(x + 0.9, y + 0.9);
      panel(g, 0x2b2140, a, b, 0.1, 0.7, 14, 50, false);
      const snack = [0xffd166, 0x7fd1ff, 0xff9aa2];
      for (let r = 0; r < 3; r++)
        for (let c = 0; c < 3; c++)
          panel(g, snack[(r + c) % 3], a, b, 0.16 + c * 0.18, 0.28 + c * 0.18, 20 + r * 10, 26 + r * 10, false);
      panel(g, 0xfff3a6, a, b, 0.78, 0.9, 30, 36, false); // buttons
      panel(g, 0x56627f, a, b, 0.15, 0.65, 4, 10, false); // pickup slot
      break;
    }

    // ─────────── shared ───────────
    case "shelf": {
      box(g, x, y, x + w, y + h, 0, 72, color);
      const a = corner(x + w, y + h), b = corner(x + w, y);
      const pal = [0xff7b7b, 0x5aa9e6, 0xffc857, 0x6fd3a0, 0xb58cf0, 0xff9ac8];
      const n = Math.max(4, Math.round(h * 5));
      [[8, 26], [30, 48], [52, 68]].forEach(([lo, hi], lv) => {
        panel(g, 0x6b472b, a, b, 0.08, 0.92, lo, hi, false);
        for (let k = 0; k < n; k++) {
          const t0 = 0.12 + k * (0.76 / n);
          const bh = 10 + ((k * 5 + lv * 3) % 4) * 2;
          panel(g, pal[(k + lv * 2) % pal.length], a, b, t0, t0 + (0.76 / n) * 0.8, lo, lo + bh, false);
        }
      });
      break;
    }
    case "cooler": {
      box(g, x + 0.25, y + 0.25, x + 0.75, y + 0.75, 0, 34, color);
      box(g, x + 0.3, y + 0.3, x + 0.7, y + 0.7, 34, 52, 0x7fd1ff);
      panel(g, 0x5aa9e6, corner(x + 0.25, y + 0.75), corner(x + 0.75, y + 0.75), 0.3, 0.7, 16, 21, false);
      break;
    }
    case "coffee": {
      box(g, x + 0.15, y + 0.15, x + 0.85, y + 0.85, 0, 30, color);
      box(g, x + 0.15, y + 0.15, x + 0.85, y + 0.85, 30, 38, 0x4a3b3b);
      const a = corner(x + 0.15, y + 0.85), b = corner(x + 0.85, y + 0.85);
      panel(g, 0x2b2140, a, b, 0.2, 0.8, 12, 25, false);
      panel(g, 0xfff3a6, a, b, 0.38, 0.62, 14, 18, false); // cup
      break;
    }
    case "plant": {
      box(g, x + 0.3, y + 0.3, x + 0.7, y + 0.7, 0, 6, 0xb85f3e); // pot
      box(g, x + 0.25, y + 0.25, x + 0.75, y + 0.75, 6, 11, 0xe0825a); // pot rim
      box(g, x + 0.45, y + 0.45, x + 0.55, y + 0.55, 11, 20, 0x6b8e4e); // stem
      box(g, x + 0.3, y + 0.2, x + 0.65, y + 0.5, 22, 34, shade(color, 1.1)); // back leaves
      box(g, x + 0.2, y + 0.3, x + 0.5, y + 0.6, 16, 28, shade(color, 0.9));
      box(g, x + 0.5, y + 0.4, x + 0.8, y + 0.7, 18, 30, color);
      box(g, x + 0.4, y + 0.4, x + 0.6, y + 0.6, 32, 40, shade(color, 1.2));
      break;
    }
  }
}

/** Wall decorations: whiteboard, clock, menu board, frames, poster, neon sign. */
function drawDecor(g: G, d: DecorDef, O: P, R: P, L: P, cols: number, rows: number) {
  const a = O;
  const b = d.wall === "back" ? R : L;
  const len = d.wall === "back" ? cols : rows;
  const t0 = d.from / len;
  const t1 = d.to / len;
  const at = (f: number) => t0 + (t1 - t0) * f;

  switch (d.kind) {
    case "whiteboard": {
      panel(g, 0xb7bfcc, a, b, t0, t1, 52, 100);
      panel(g, 0xffffff, a, b, at(0.03), at(0.97), 55, 97, false);
      panel(g, 0x2b2f45, a, b, at(0.08), at(0.55), 88, 90, false);
      panel(g, 0x5aa9e6, a, b, at(0.08), at(0.4), 80, 82, false);
      panel(g, 0xff7b7b, a, b, at(0.08), at(0.5), 72, 74, false);
      panel(g, 0x2fa36b, a, b, at(0.66), at(0.74), 60, 74, false); // chart bars
      panel(g, 0xffc857, a, b, at(0.78), at(0.86), 60, 82, false);
      panel(g, 0x5aa9e6, a, b, at(0.9), at(0.96), 60, 68, false);
      panel(g, 0xb7bfcc, a, b, t0, t1, 49, 52); // marker tray
      break;
    }
    case "clock": {
      panel(g, 0x2b2f45, a, b, t0, t1, 70, 96);
      panel(g, 0xfffbe8, a, b, at(0.1), at(0.9), 73, 93, false);
      panel(g, 0x2b2f45, a, b, at(0.46), at(0.54), 83, 91, false);
      panel(g, 0xe0455a, a, b, at(0.5), at(0.78), 82, 84, false);
      break;
    }
    case "menu": {
      panel(g, 0x8a6a4a, a, b, t0, t1, 50, 100);
      panel(g, 0x2f4a3c, a, b, at(0.03), at(0.97), 53, 97, false);
      panel(g, 0xffd166, a, b, at(0.3), at(0.7), 88, 91, false); // title
      [78, 70, 62].forEach((z) => {
        panel(g, 0xe8e8dc, a, b, at(0.1), at(0.5), z, z + 2, false);
        panel(g, 0xe8e8dc, a, b, at(0.72), at(0.9), z, z + 2, false);
      });
      panel(g, 0xff9aa2, a, b, at(0.1), at(0.18), 56, 59, false); // little drawing
      break;
    }
    case "frames": {
      const art = [0xff8fab, 0x7fd1ff, 0xffd166];
      const hs: [number, number][] = [[58, 90], [66, 98], [60, 86]];
      for (let i = 0; i < 3; i++) {
        const s0 = at(i / 3 + 0.04);
        const s1 = at((i + 1) / 3 - 0.04);
        const e = (s1 - s0) * 0.14;
        panel(g, 0x6b472b, a, b, s0, s1, hs[i][0], hs[i][1]);
        panel(g, 0xfff8ec, a, b, s0 + e, s1 - e, hs[i][0] + 3, hs[i][1] - 3, false);
        panel(g, art[i], a, b, s0 + e * 1.8, s1 - e * 1.8, hs[i][0] + 6, hs[i][1] - 6, false);
      }
      break;
    }
    case "poster": {
      const m = (t0 + t1) / 2;
      const e = (t1 - t0) * 0.1;
      panel(g, 0xfff8ec, a, b, t0, t1, 60, 102);
      panel(g, 0xffc2d4, a, b, t0 + e, t1 - e, 64, 98, false);
      panel(g, 0xfff3a6, a, b, m - e * 2.5, m + e * 2.5, 76, 90, false);
      panel(g, 0x9be3c3, a, b, t0 + e, t1 - e, 64, 72, false);
      break;
    }
    case "neon": {
      panel(g, 0x2b2f45, a, b, t0, t1, 60, 100);
      panel(g, 0xff5ea8, a, b, at(0.1), at(0.9), 83, 87, false);
      panel(g, 0x5ee6ff, a, b, at(0.1), at(0.6), 72, 75, false);
      panel(g, 0xffd166, a, b, at(0.68), at(0.9), 72, 75, false);
      break;
    }
  }
}

/** A colored door on the back or left wall, one tile wide. */
function wallDoor(g: G, a: P, b: P, len: number, at: number, color: number, trim: number) {
  const f0 = at / len, f1 = (at + 1) / len, d = 1 / len;
  panel(g, trim, a, b, f0, f1, 0, 92);
  panel(g, color, a, b, f0 + 0.14 * d, f1 - 0.14 * d, 0, 86);
  panel(g, shade(color, 0.8), a, b, f0 + 0.28 * d, f1 - 0.28 * d, 12, 40, false);
  panel(g, shade(color, 0.8), a, b, f0 + 0.28 * d, f1 - 0.28 * d, 50, 76, false);
  panel(g, 0xffd166, a, b, f1 - 0.34 * d, f1 - 0.22 * d, 40, 46, false); // knob
}

/** Draws a room and returns every object it created, so the scene can destroy them later. */
export function drawRoom(scene: Phaser.Scene, room: RoomDef): Phaser.GameObjects.GameObject[] {
  const objs: Phaser.GameObjects.GameObject[] = [];
  const mk = (depth: number) => {
    const gfx = scene.add.graphics().setDepth(depth);
    objs.push(gfx);
    return gfx;
  };

  const { cols, rows, theme: T } = room;
  const g = mk(-10);
  const O = corner(0, 0);
  const R = corner(cols, 0);
  const L = corner(0, rows);
  const Bm = corner(cols, rows);
  const down = (p: P, z: number) => up(p, -z);

  // ---- floor slab (the thick edge at the front) ----
  poly(g, T.slabL, [L, Bm, down(Bm, SLAB), down(L, SLAB)]);
  poly(g, T.slabR, [Bm, R, down(R, SLAB), down(Bm, SLAB)]);

  // ---- floor ----
  const floorColor = (x: number, y: number) => {
    if (T.floor === "plank") return shade(T.floorA, [1, 0.93, 1.06, 0.97][(x * 5 + y * 3) % 4]);
    return (x + y) % 2 === 0 ? T.floorA : T.floorB;
  };
  const gridAlpha = T.floor === "carpet" ? 0.05 : 0.15;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const pts = [corner(x, y), corner(x + 1, y), corner(x + 1, y + 1), corner(x, y + 1)];
      fill(g, floorColor(x, y), pts);
      stroke(g, pts, 1, 0x4a3320, gridAlpha);
    }
  stroke(g, [L, Bm, R], LINE, OUTLINE, 1, false);

  // ---- rugs ----
  for (const { x0, y0, x1, y1, c } of room.rugs ?? []) {
    const rug = (a: number, b: number, c2: number, d: number, col: number) => {
      const pts = [corner(a, b), corner(c2, b), corner(c2, d), corner(a, d)];
      fill(g, col, pts);
      stroke(g, pts, 2, shade(col, 0.7));
    };
    rug(x0, y0, x1, y1, c);
    rug(x0 + 0.3, y0 + 0.3, x1 - 0.3, y1 - 0.3, shade(c, 1.15));
    rug(x0 + 0.6, y0 + 0.6, x1 - 0.6, y1 - 0.6, c);
  }

  // ---- door mats on the floor ----
  for (const p of room.portals) {
    const col = MAT_COLOR;
    const pts = [corner(p.x, p.y), corner(p.x + 1, p.y), corner(p.x + 1, p.y + 1), corner(p.x, p.y + 1)];
    fill(g, col, pts);
    stroke(g, pts, 2, OUTLINE);
    const m = 0.22;
    fill(g, shade(col, 1.2), [
      corner(p.x + m, p.y + m), corner(p.x + 1 - m, p.y + m),
      corner(p.x + 1 - m, p.y + 1 - m), corner(p.x + m, p.y + 1 - m),
    ]);
  }

  // ---- walls ----
  for (let i = 0; i < cols; i++)
    panel(g, i % 2 ? T.backB : T.backA, O, R, i / cols, (i + 1) / cols, 0, WALL_H, false);
  for (let i = 0; i < rows; i++)
    panel(g, i % 2 ? T.leftB : T.leftA, O, L, i / rows, (i + 1) / rows, 0, WALL_H, false);
  stroke(g, [O, R, up(R, WALL_H), up(O, WALL_H)], LINE, OUTLINE);
  stroke(g, [O, L, up(L, WALL_H), up(O, WALL_H)], LINE, OUTLINE);

  // ---- wainscot (tiles / paneling on the lower wall) ----
  if (T.wainscot !== undefined) {
    const wc = T.wainscot;
    for (const [a, b, n] of [[O, R, cols], [O, L, rows]] as const) {
      for (let i = 0; i < n; i++)
        panel(g, i % 2 ? wc : shade(wc, 0.95), a, b, i / n, (i + 1) / n, 9, 36, false);
      panel(g, shade(wc, 0.8), a, b, 0, 1, 22, 23.5, false);
      panel(g, T.trim, a, b, 0, 1, 36, 40);
    }
  }
  for (const [a, b] of [[O, R], [O, L]] as const) {
    panel(g, T.trim, a, b, 0, 1, 0, 9); // baseboard
    panel(g, T.trim, a, b, 0, 1, WALL_H - 7, WALL_H); // top trim
  }

  // ---- windows ----
  const win = (a: P, b: P, len: number, from: number, to: number) => {
    const t0 = from / len, t1 = to / len, d = 0.2 / len, m = (t0 + t1) / 2;
    panel(g, 0xfff8ec, a, b, t0, t1, 42, 98);
    panel(g, 0x8fd3ff, a, b, t0 + d, t1 - d, 47, 93, false);
    panel(g, 0xc9ecff, a, b, t0 + d, t1 - d, 72, 93, false);
    panel(g, 0xffffff, a, b, t0 + d * 2.5, t0 + d * 7, 58, 65, false); // cloud
    panel(g, 0xfff8ec, a, b, m - d * 0.4, m + d * 0.4, 47, 93, false);
    panel(g, 0xfff8ec, a, b, t0 + d, t1 - d, 68, 71, false);
    panel(g, 0xf1dcc0, a, b, t0 - d * 0.8, t1 + d * 0.8, 38, 43); // sill
  };
  for (const w of room.windows) {
    if (w.wall === "back") win(O, R, cols, w.from, w.to);
    else win(O, L, rows, w.from, w.to);
  }

  // ---- wall decorations ----
  for (const d of room.decor) drawDecor(g, d, O, R, L, cols, rows);

  // ---- doors on the wall + labels ----
  for (const p of room.portals) {
    const dest = ROOMS[p.to];
    let lx: number;
    let ly: number;
    if (p.y === 0) {
      wallDoor(g, O, R, cols, p.x, DOOR_COLOR, T.trim);
      const m = lerp(corner(p.x, 0), corner(p.x + 1, 0), 0.5);
      lx = m.x;
      ly = m.y - 98;
    } else if (p.x === 0) {
      wallDoor(g, O, L, rows, p.y, DOOR_COLOR, T.trim);
      const m = lerp(corner(0, p.y), corner(0, p.y + 1), 0.5);
      lx = m.x;
      ly = m.y - 98;
    } else {
      const c = toScreen(p.x, p.y);
      lx = c.x;
      ly = c.y - 30;
    }
    const label = scene.add
      .text(lx, ly, dest.name, {
        fontFamily: "monospace",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#15121c",
        backgroundColor: "#fff8ec",
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(5000);
    objs.push(label);
  }

  // ---- furniture (each piece gets its own depth so characters sort correctly) ----
  for (const f of room.furniture) {
    const fg = mk((f.x + f.w - 1 + f.y + f.h - 1) * 10);
    drawFurniture(fg, f);
  }

  return objs;
}