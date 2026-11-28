import type Phaser from "phaser";
import { COLS, ROWS, FURNITURE, type FurnitureItem } from "@/shared/office";
import { OUTLINE } from "@/shared/characters";
import { corner } from "./iso";

type P = { x: number; y: number };
type G = Phaser.GameObjects.Graphics;

const WALL_H = 110;
const SLAB = 10;
const LINE = 2;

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

function poly(g: G, color: number, pts: P[], line = true) {
  fill(g, color, pts);
  if (line) stroke(g, pts, LINE, OUTLINE);
}

function panel(g: G, color: number, a: P, b: P, t0: number, t1: number, z0: number, z1: number, line = true) {
  const p0 = lerp(a, b, t0);
  const p1 = lerp(a, b, t1);
  poly(g, color, [up(p0, z0), up(p1, z0), up(p1, z1), up(p0, z1)], line);
}

function box(g: G, x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, color: number) {
  const A = corner(x0, y0), B = corner(x1, y0), C = corner(x1, y1), D = corner(x0, y1);
  poly(g, shade(color, 0.82), [up(D, z0), up(C, z0), up(C, z1), up(D, z1)]);
  poly(g, shade(color, 0.64), [up(C, z0), up(B, z0), up(B, z1), up(C, z1)]);
  poly(g, shade(color, 1.1), [up(A, z1), up(B, z1), up(C, z1), up(D, z1)]);
  stroke(g, [up(D, z1), up(C, z1), up(B, z1)], 1, 0xffffff, 0.45, false);
}

function drawFurniture(g: G, f: FurnitureItem) {
  const { x, y, w, h, color } = f;
  switch (f.kind) {
    case "desk": {
      box(g, x, y, x + w, y + h, 0, 20, color);
      const a = corner(x, y + h), b = corner(x + w, y + h);
      panel(g, shade(color, 0.7), a, b, 0.06, 0.46, 3, 15);
      panel(g, shade(color, 0.7), a, b, 0.54, 0.94, 3, 15);
      box(g, x + 0.3, y + 0.4, x + 0.45, y + 0.55, 20, 24, 0x56627f);
      box(g, x + 0.12, y + 0.3, x + 0.62, y + 0.45, 24, 38, 0x56627f);
      panel(g, 0x9fe3ff, corner(x + 0.12, y + 0.45), corner(x + 0.62, y + 0.45), 0.1, 0.9, 26, 36, false);
      box(g, x + 0.2, y + 0.62, x + 0.85, y + 0.88, 20, 21.5, 0xffffff);
      box(g, x + 1.4, y + 0.35, x + 1.62, y + 0.57, 20, 26, 0xff9aa2);
      break;
    }
    case "chair": {
      box(g, x + 0.4, y + 0.4, x + 0.6, y + 0.6, 0, 8, 0x56627f);
      box(g, x + 0.12, y + 0.12, x + 0.88, y + 0.88, 8, 13, color);
      box(g, x + 0.12, y + 0.74, x + 0.88, y + 0.88, 13, 30, shade(color, 0.92));
      break;
    }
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
    case "sofa": {
      box(g, x, y, x + w, y + h, 0, 13, color);
      box(g, x, y, x + w, y + 0.35, 13, 32, shade(color, 0.92));
      box(g, x, y + 0.35, x + 0.3, y + h, 13, 22, shade(color, 0.95));
      box(g, x + w - 0.3, y + 0.35, x + w, y + h, 13, 22, shade(color, 0.95));
      box(g, x + 0.45, y + 0.4, x + 0.85, y + 0.75, 13, 25, 0xffd166);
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
      panel(g, 0xfff3a6, a, b, 0.38, 0.62, 14, 18, false);
      break;
    }
    case "plant": {
      box(g, x + 0.28, y + 0.28, x + 0.72, y + 0.72, 0, 10, 0xe8845a);
      box(g, x + 0.18, y + 0.18, x + 0.82, y + 0.82, 10, 26, color);
      box(g, x + 0.3, y + 0.3, x + 0.7, y + 0.7, 26, 38, shade(color, 1.15));
      break;
    }
    case "table": {
      const leg = 0x8a6a4a;
      for (const [lx, ly] of [[0.1, 0.1], [w - 0.3, 0.1], [0.1, h - 0.3], [w - 0.3, h - 0.3]])
        box(g, x + lx, y + ly, x + lx + 0.2, y + ly + 0.2, 0, 12, leg);
      box(g, x, y, x + w, y + h, 12, 17, color);
      box(g, x + 0.7, y + 0.6, x + 0.95, y + 0.85, 17, 23, 0xff9aa2);
      box(g, x + 1.15, y + 0.5, x + 1.65, y + 1.1, 17, 18.5, 0xdfe6ee);
      break;
    }
    case "beanbag": {
      box(g, x + 0.1, y + 0.1, x + 0.9, y + 0.9, 0, 12, color);
      box(g, x + 0.22, y + 0.22, x + 0.78, y + 0.78, 12, 17, shade(color, 1.05));
      break;
    }
  }
}

export function drawRoom(scene: Phaser.Scene) {
  const g = scene.add.graphics().setDepth(-10);
  const O = corner(0, 0);
  const R = corner(COLS, 0);
  const L = corner(0, ROWS);
  const Bm = corner(COLS, ROWS);
  const down = (p: P, z: number) => up(p, -z);

  poly(g, 0xc58d5c, [L, Bm, down(Bm, SLAB), down(L, SLAB)]);
  poly(g, 0x9f6f45, [Bm, R, down(R, SLAB), down(Bm, SLAB)]);

  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const pts = [corner(x, y), corner(x + 1, y), corner(x + 1, y + 1), corner(x, y + 1)];
      fill(g, (x + y) % 2 === 0 ? 0xfdf0d5 : 0xf6dfb8, pts);
      stroke(g, pts, 1, 0x7a5a30, 0.15);
    }
  stroke(g, [L, Bm, R], LINE, OUTLINE, 1, false);

  const rug = (x0: number, y0: number, x1: number, y1: number, c: number) => {
    const pts = [corner(x0, y0), corner(x1, y0), corner(x1, y1), corner(x0, y1)];
    fill(g, c, pts);
    stroke(g, pts, 2, shade(c, 0.7));
  };
  rug(4, 4, 12, 6, 0xf29cb0);
  rug(4.3, 4.3, 11.7, 5.7, 0xf9bccb);
  rug(4.6, 4.6, 11.4, 5.4, 0xf29cb0);

  for (let i = 0; i < COLS; i++)
    panel(g, i % 2 ? 0xb7d3f5 : 0xaecbf0, O, R, i / COLS, (i + 1) / COLS, 0, WALL_H, false);
  for (let i = 0; i < ROWS; i++)
    panel(g, i % 2 ? 0xa6c3ec : 0x9dbbe6, O, L, i / ROWS, (i + 1) / ROWS, 0, WALL_H, false);
  stroke(g, [O, R, up(R, WALL_H), up(O, WALL_H)], LINE, OUTLINE);
  stroke(g, [O, L, up(L, WALL_H), up(O, WALL_H)], LINE, OUTLINE);
  for (const [a, b] of [[O, R], [O, L]] as const) {
    panel(g, 0xfff3dc, a, b, 0, 1, 0, 9);
    panel(g, 0xfff3dc, a, b, 0, 1, WALL_H - 7, WALL_H);
  }

  const win = (a: P, b: P, len: number, from: number, to: number) => {
    const t0 = from / len, t1 = to / len, d = 0.2 / len, m = (t0 + t1) / 2;
    panel(g, 0xfff8ec, a, b, t0, t1, 42, 98);
    panel(g, 0x8fd3ff, a, b, t0 + d, t1 - d, 47, 93, false);
    panel(g, 0xc9ecff, a, b, t0 + d, t1 - d, 72, 93, false);
    panel(g, 0xffffff, a, b, t0 + d * 2.5, t0 + d * 7, 58, 65, false);
    panel(g, 0xfff8ec, a, b, m - d * 0.4, m + d * 0.4, 47, 93, false);
    panel(g, 0xfff8ec, a, b, t0 + d, t1 - d, 68, 71, false);
    panel(g, 0xf1dcc0, a, b, t0 - d * 0.8, t1 + d * 0.8, 38, 43);
  };
  win(O, R, COLS, 1.2, 3.8);
  win(O, R, COLS, 10.2, 12.8);
  win(O, L, ROWS, 9.2, 10.8);

  {
    const t0 = 5.0 / COLS, t1 = 7.0 / COLS, d = 0.2 / COLS, m = (t0 + t1) / 2;
    panel(g, 0xfff8ec, O, R, t0, t1, 60, 102);
    panel(g, 0xffc2d4, O, R, t0 + d, t1 - d, 64, 98, false);
    panel(g, 0xfff3a6, O, R, m - d * 2.5, m + d * 2.5, 76, 90, false);
    panel(g, 0x9be3c3, O, R, t0 + d, t1 - d, 64, 72, false);
  }

  {
    const t0 = 5.2 / ROWS, t1 = 6.8 / ROWS, d = 0.2 / ROWS;
    panel(g, 0xfff3dc, O, L, t0 - d, t1 + d, 0, 90);
    panel(g, 0xb5764a, O, L, t0, t1, 0, 84);
    panel(g, 0x9c5f38, O, L, t0 + d * 1.5, t1 - d * 1.5, 10, 40, false);
    panel(g, 0x9c5f38, O, L, t0 + d * 1.5, t1 - d * 1.5, 48, 76, false);
    panel(g, 0xffd166, O, L, t1 - d * 4, t1 - d * 2.5, 38, 43, false);
  }

  for (const f of FURNITURE) {
    const fg = scene.add.graphics().setDepth((f.x + f.w - 1 + f.y + f.h - 1) * 10);
    drawFurniture(fg, f);
  }
}