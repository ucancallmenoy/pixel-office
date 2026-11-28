import type { Dir } from "./office";

export const OUTLINE = 0x15121c;
export const SPRITE_H = 20;
export const SPRITE_CX = 8;

export interface CharacterDef {
  name: string;
  skin: number;
  hair: number;
  top: number;
  bottom: number;
  shoes: number;
  accent: number;
  outfit?: "suit" | "blazer" | "vest";
  sleeve?: number;
  legs?: number;
  skirt?: boolean;
  glasses?: boolean;
}

export const CHARACTERS: CharacterDef[] = [
  { name: "Sunny", skin: 0xffdcb8, hair: 0xf2c14e, top: 0x4f9de8, bottom: 0x34407a, shoes: 0xffffff, accent: 0xffe066 },
  { name: "Berry", skin: 0xffe3d3, hair: 0xff7eb6, top: 0xff9ac8, bottom: 0xc4568f, shoes: 0xffffff, accent: 0xe8365d },
  { name: "Mochi", skin: 0xe9b88c, hair: 0x7a4b30, top: 0x7fdcbc, bottom: 0x3f5a6e, shoes: 0xfff4d6, accent: 0xff9eae },
  { name: "Ruby", skin: 0xf6cfae, hair: 0x2a2236, top: 0xe0455a, bottom: 0x2f2f4f, shoes: 0xffffff, accent: 0xffd23f },

  { name: "Reed", skin: 0xf6cfae, hair: 0x3b2a20, top: 0x2f3f6b, bottom: 0x2a3760, shoes: 0x1c1a24, accent: 0xe0455a, outfit: "suit" },
  { name: "Park", skin: 0xffe0c4, hair: 0x1f1a2b, top: 0xb9c0cc, bottom: 0x4a4f63, shoes: 0x2b2140, accent: 0xffd23f, outfit: "blazer", skirt: true, legs: 0xffe0c4 },
  { name: "Chen", skin: 0xe9b88c, hair: 0xcfd3dc, top: 0x3d4152, bottom: 0x3d4152, shoes: 0x1c1a24, accent: 0x3ec6b0, outfit: "suit", glasses: true },
  { name: "Morgan", skin: 0xd9a577, hair: 0x6b3f25, top: 0x5b6f8c, bottom: 0x3a3f55, shoes: 0x5a3a28, accent: 0xffc857, outfit: "vest", sleeve: 0xffffff },
  { name: "Nova", skin: 0xffdcb8, hair: 0xe8c26a, top: 0xf3e6d0, bottom: 0x2b2b3d, shoes: 0x7a2e3a, accent: 0xe0455a, outfit: "blazer", skirt: true, legs: 0xffdcb8 },
  { name: "Vega", skin: 0x8d5a3b, hair: 0x1b1522, top: 0x2fa59a, bottom: 0x2f6f6a, shoes: 0xf5f0e6, accent: 0xffd23f, outfit: "blazer" },
];
export const CHARACTER_COUNT = CHARACTERS.length;

export interface Rect {
  c: number;
  x: number;
  y: number;
  w: number;
  h: number;
  o: boolean;
}

const shade = (c: number, f: number) => {
  const r = Math.min(255, Math.round(((c >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((c >> 8) & 255) * f));
  const b = Math.min(255, Math.round((c & 255) * f));
  return (r << 16) | (g << 8) | b;
};

export function buildCharacter(design: number, dir: Dir, step: number, bob: number): Rect[] {
  const d = CHARACTERS[design] ?? CHARACTERS[0];
  const front = dir === "SE" || dir === "SW";
  const t = bob;
  const rects: Rect[] = [];
  const add = (c: number, x: number, y: number, w: number, h: number, o = true) =>
    rects.push({ c, x, y, w, h, o });
  const head = (c: number, x: number, y: number, w: number, h: number, o = true) =>
    add(c, x, y + t, w, h, o);

  const legC = d.legs ?? d.bottom;
  const lL = step === 1 ? 1 : 0;
  const lR = step === 3 ? 1 : 0;
  add(legC, 5, 16, 2, 2 - lL);
  add(d.shoes, 4, 18 - lL, 3, 2);
  add(legC, 9, 16, 2, 2 - lR);
  add(d.shoes, 9, 18 - lR, 3, 2);
  if (d.skirt) add(d.bottom, 5, 16, 6, 1);

  const sleeve = d.sleeve ?? d.top;
  add(d.top, 5, 13 + t, 6, 3 - t);
  const sw = step === 1 ? 1 : step === 3 ? -1 : 0;
  add(sleeve, 3, 13 + t + sw, 2, 2);
  add(d.skin, 3, 15 + t + sw, 2, 1);
  add(sleeve, 11, 13 + t - sw, 2, 2);
  add(d.skin, 11, 15 + t - sw, 2, 1);

  if (front && d.outfit) {
    const by = 13 + t;
    const bh = 3 - t;
    const white = 0xffffff;
    if (d.outfit === "suit") {
      add(white, 7, by, 2, bh, false);
      add(white, 6, by, 1, 1, false);
      add(white, 9, by, 1, 1, false);
      add(d.accent, 7, by + 1, 2, bh - 1, false);
      add(shade(d.top, 0.78), 6, by + 1, 1, bh - 1, false);
      add(shade(d.top, 0.78), 9, by + 1, 1, bh - 1, false);
    } else if (d.outfit === "blazer") {
      add(white, 7, by, 2, bh, false);
      add(white, 6, by, 1, 1, false);
      add(white, 9, by, 1, 1, false);
      add(shade(d.top, 0.78), 6, by + 1, 1, bh - 1, false);
      add(d.accent, 9, by + 1, 1, 1, false);
    } else {
      add(white, 6, by, 4, bh, false);
      add(d.accent, 7, by + 1, 2, bh - 1, false);
    }
  }

  head(d.skin, 4, 3, 8, 10);
  head(d.skin, 2, 4, 12, 8);
  head(d.skin, 1, 5, 14, 6);

  const c = d.hair;
  if (front) {
    head(c, 4, 2, 8, 1);
    head(c, 3, 3, 10, 3);
    head(c, 2, 4, 12, 2);
    head(c, 1, 5, 1, 3);
    head(c, 14, 5, 1, 3);
    head(c, 8, 6, 1, 1, false);
  } else {
    head(c, 4, 2, 8, 11);
    head(c, 2, 4, 12, 8);
    head(c, 1, 5, 14, 6);
  }

  switch (design) {
    case 0:
      head(c, 8, 0, 2, 2);
      break;
    case 1:
      head(c, -1, 7, 2, 6);
      head(d.accent, -1, 6, 2, 1);
      head(c, 15, 7, 2, 6);
      head(d.accent, 15, 6, 2, 1);
      break;
    case 2:
      head(d.top, 3, 2, 10, front ? 3 : 5);
      head(d.top, 3, 0, 3, 3);
      head(d.top, 10, 0, 3, 3);
      head(d.accent, 4, 1, 1, 2, false);
      head(d.accent, 11, 1, 1, 2, false);
      break;
    case 3:
      if (front) {
        head(c, 1, 5, 2, 8);
        head(c, 13, 5, 2, 8);
      } else {
        head(c, 1, 5, 14, 8);
      }
      head(d.accent, 10, 4, 2, 1, false);
      break;
    case 4:
      head(c, 5, 1, 6, 1);
      break;
    case 5:
      if (front) {
        head(c, 1, 5, 2, 9);
        head(c, 13, 5, 2, 9);
      } else {
        head(c, 1, 5, 14, 9);
      }
      break;
    case 6:
      head(c, 5, 1, 6, 1);
      head(c, 3, 2, 3, 1);
      break;
    case 7:
      head(c, 5, 1, 5, 1);
      break;
    case 8:
      head(c, 6, 0, 4, 2);
      break;
    case 9:
      head(c, 11, 1, 4, 2);
      if (front) head(c, 14, 3, 2, 7);
      else head(c, 13, 3, 3, 9);
      break;
  }

  if (front) {
    const L = dir === "SE" ? 1 : 0;
    head(0x2b2140, 4 + L, 6, 2, 3, false);
    head(0x2b2140, 10 + L, 6, 2, 3, false);
    head(0xffffff, 4 + L, 6, 1, 1, false);
    head(0xffffff, 10 + L, 6, 1, 1, false);
    head(0xff9eae, 3 + L, 9, 2, 1, false);
    head(0xff9eae, 11 + L, 9, 2, 1, false);
    head(0xb5485a, 7 + L, 10, 2, 1, false);
    if (!d.outfit) add(d.accent, 7, 14 + t, 2, 1, false);

    if (d.glasses) {
      const f = 0x3a3350;
      for (const gx of [3 + L, 9 + L]) {
        head(f, gx, 5, 4, 1, false);
        head(f, gx, 9, 4, 1, false);
        head(f, gx, 6, 1, 3, false);
        head(f, gx + 3, 6, 1, 3, false);
      }
      head(f, 7 + L, 6, 2, 1, false);
    }
  }

  return rects;
}