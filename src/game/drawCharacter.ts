import type Phaser from "phaser";
import type { Dir } from "@/shared/office";
import { OUTLINE, SPRITE_CX, SPRITE_H, buildCharacter } from "@/shared/characters";

export const PX = 2;
export const CHAR_H = 22 * PX;

export function drawCharacter(
  g: Phaser.GameObjects.Graphics,
  design: number,
  dir: Dir,
  step: number,
  bob: number,
) {
  g.clear();
  const rects = buildCharacter(design, dir, step, bob);
  const px = (x: number) => (x - SPRITE_CX) * PX;
  const py = (y: number) => (y - SPRITE_H) * PX;

  g.fillStyle(0x000000, 0.25);
  g.fillEllipse(0, -1, 28, 9);

  g.fillStyle(OUTLINE, 1);
  for (const r of rects)
    if (r.o) g.fillRect(px(r.x - 1), py(r.y - 1), (r.w + 2) * PX, (r.h + 2) * PX);
  for (const r of rects) {
    g.fillStyle(r.c, 1);
    g.fillRect(px(r.x), py(r.y), r.w * PX, r.h * PX);
  }
}