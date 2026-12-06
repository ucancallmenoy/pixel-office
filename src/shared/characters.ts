import type { Dir } from "./office";

export const OUTLINE = 0x15121c;
export const SPRITE_H = 20;
export const SPRITE_CX = 8;

export type HairStyle =
  | "short" | "tuft" | "sidepart" | "spiky" | "pompadour" | "quiff" | "curly"
  | "long" | "bangs" | "wavy" | "bob" | "ponytail" | "bun" | "twintails";

export interface CharacterDef {
  name: string;
  skin: number;
  hair: number;
  hairStyle: HairStyle;
  hairAcc?: "ribbons" | "clip" | "beanie";
  top: number;
  bottom: number;
  shoes: number;
  accent: number;
  outfit?: "suit" | "blazer" | "vest" | "gown";
  sleeve?: number;
  legs?: number;
  skirt?: boolean;
  glasses?: boolean;
}

export const CHARACTERS: CharacterDef[] = [
  { name: "Sunny", skin: 0xffdcb8, hair: 0xf2c14e, hairStyle: "tuft", top: 0x4f9de8, bottom: 0x34407a, shoes: 0xffffff, accent: 0xffe066 },
  { name: "Berry", skin: 0xffe3d3, hair: 0xff7eb6, hairStyle: "twintails", hairAcc: "ribbons", top: 0xff9ac8, bottom: 0xc4568f, shoes: 0xffffff, accent: 0xe8365d },
  { name: "Mochi", skin: 0xe9b88c, hair: 0x7a4b30, hairStyle: "short", hairAcc: "beanie", top: 0x7fdcbc, bottom: 0x3f5a6e, shoes: 0xfff4d6, accent: 0xff9eae },
  { name: "Ruby", skin: 0xf6cfae, hair: 0x2a2236, hairStyle: "bob", hairAcc: "clip", top: 0xe0455a, bottom: 0x2f2f4f, shoes: 0xffffff, accent: 0xffd23f },
  { name: "Reed", skin: 0xf6cfae, hair: 0x3b2a20, hairStyle: "short", top: 0x2f3f6b, bottom: 0x2a3760, shoes: 0x1c1a24, accent: 0xe0455a, outfit: "suit" },
  { name: "Park", skin: 0xffe0c4, hair: 0x1f1a2b, hairStyle: "bangs", top: 0xb9c0cc, bottom: 0x4a4f63, shoes: 0x2b2140, accent: 0xffd23f, outfit: "blazer", skirt: true, legs: 0xffe0c4 },
  { name: "Chen", skin: 0xe9b88c, hair: 0xcfd3dc, hairStyle: "quiff", top: 0x3d4152, bottom: 0x3d4152, shoes: 0x1c1a24, accent: 0x3ec6b0, outfit: "suit", glasses: true },
  { name: "Morgan", skin: 0xd9a577, hair: 0x6b3f25, hairStyle: "curly", top: 0x5b6f8c, bottom: 0x3a3f55, shoes: 0x5a3a28, accent: 0xffc857, outfit: "vest", sleeve: 0xffffff },
  { name: "Noy", skin: 0xf0c8a0, hair: 0x1f1b28, hairStyle: "sidepart", top: 0x23232e, bottom: 0x23232e, shoes: 0x111018, accent: 0x23232e, outfit: "suit" },  { name: "Drei", skin: 0xffdcb8, hair: 0xf7d94c, hairStyle: "wavy", top: 0xffc928, bottom: 0xffc928, shoes: 0xfff3b0, accent: 0xdff6ff, outfit: "gown", sleeve: 0xffdcb8, legs: 0xffdcb8 },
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
  if (d.outfit === "gown") {
    add(d.top, 4, 16, 8, 1);
    add(d.top, 3, 17, 10, 2);
    add(shade(d.top, 0.88), 6, 17, 1, 2, false);
    add(shade(d.top, 0.88), 9, 17, 1, 2, false);
    add(shade(d.top, 1.2), 3, 18, 10, 1, false);
  }

  const sleeve = d.sleeve ?? d.top;
  add(d.top, 5, 13 + t, 6, 3 - t);
  const sw = step === 1 ? 1 : step === 3 ? -1 : 0;
  add(sleeve, 3, 13 + t + sw, 2, 2);
  add(d.skin, 3, 15 + t + sw, 2, 1);
  add(sleeve, 11, 13 + t - sw, 2, 2);
  add(d.skin, 11, 15 + t - sw, 2, 1);

  if (d.outfit === "gown") {
    add(d.skin, 5, 13 + t, 6, 1, false);
    if (front) {
      add(d.skin, 7, 14 + t, 2, 1, false);
      add(d.accent, 6, 13 + t, 4, 1, false);
      add(0xffffff, 7, 14 + t, 2, 1, false);
      add(shade(d.top, 0.85), 5, 15 + t, 6, 1, false);
    }
  } else if (front && d.outfit) {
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
    } else if (d.outfit === "vest") {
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

  const sides = (h: number) => {
    if (front) {
      head(c, 1, 5, 2, h);
      head(c, 13, 5, 2, h);
    } else {
      head(c, 1, 5, 14, h);
    }
  };

  switch (d.hairStyle) {
    case "short":
      head(c, 5, 1, 6, 1);
      break;
    case "tuft":
      head(c, 8, 0, 2, 2);
      break;
    case "sidepart":
      head(c, 4, 1, 8, 1);
      head(c, 3, 2, 2, 1);
      break;
    case "spiky":
      head(c, 4, 1, 8, 1);
      head(c, 4, 0, 2, 1);
      head(c, 7, -1, 2, 2);
      head(c, 10, 0, 2, 1);
      break;
    case "pompadour":
      head(c, 4, 0, 8, 2);
      head(c, 5, -1, 6, 1);
      break;
    case "quiff":
      head(c, 6, 0, 6, 2);
      head(c, 9, -1, 3, 1);
      break;
    case "curly":
      head(c, 3, 1, 10, 2);
      head(c, 3, 0, 3, 1);
      head(c, 6, -1, 4, 2);
      head(c, 10, 0, 3, 1);
      break;
    case "long":
      sides(9);
      break;
    case "bangs":
      sides(9);
      if (front) head(c, 3, 5, 10, 1);
      break;
    case "wavy":
      if (front) {
        head(c, 0, 5, 3, 10);
        head(c, 13, 5, 3, 10);
        head(c, 1, 15, 2, 1);
        head(c, 13, 15, 2, 1);
      } else {
        head(c, 0, 5, 16, 10);
        head(c, 1, 15, 14, 1);
      }
      break;
    case "bob":
      sides(8);
      break;
    case "ponytail":
      head(c, 11, 1, 4, 2);
      if (front) head(c, 14, 3, 2, 7);
      else head(c, 13, 3, 3, 9);
      break;
    case "bun":
      head(c, 6, -1, 4, 3);
      break;
    case "twintails":
      head(c, -1, 7, 2, 6);
      head(c, 15, 7, 2, 6);
      break;
  }

  if (d.hairAcc === "ribbons") {
    head(d.accent, -1, 6, 2, 1);
    head(d.accent, 15, 6, 2, 1);
  } else if (d.hairAcc === "clip") {
    head(d.accent, 10, 4, 2, 1, false);
  } else if (d.hairAcc === "beanie") {
    head(d.top, 3, 2, 10, front ? 3 : 5);
    head(d.top, 3, 0, 3, 3);
    head(d.top, 10, 0, 3, 3);
    head(d.accent, 4, 1, 1, 2, false);
    head(d.accent, 11, 1, 1, 2, false);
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