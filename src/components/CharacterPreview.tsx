"use client";

import { useEffect, useRef } from "react";
import { OUTLINE, SPRITE_CX, SPRITE_H, buildCharacter } from "@/shared/characters";

const css = (c: number) => `#${c.toString(16).padStart(6, "0")}`;
const UNITS = 24;

export default function CharacterPreview({ design, scale = 5 }: { design: number; scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    let bob = 0;
    const X = (x: number) => (x - SPRITE_CX + 12) * scale;
    const Y = (y: number) => (y - SPRITE_H + 22) * scale;

    const draw = () => {
      ctx.clearRect(0, 0, UNITS * scale, UNITS * scale);
      ctx.imageSmoothingEnabled = false;
      const rects = buildCharacter(design, "SE", 0, bob);

      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.beginPath();
      ctx.ellipse(12 * scale, 22 * scale, 6 * scale, 1.8 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = css(OUTLINE);
      for (const r of rects)
        if (r.o) ctx.fillRect(X(r.x - 1), Y(r.y - 1), (r.w + 2) * scale, (r.h + 2) * scale);
      for (const r of rects) {
        ctx.fillStyle = css(r.c);
        ctx.fillRect(X(r.x), Y(r.y), r.w * scale, r.h * scale);
      }
    };

    draw();
    const id = setInterval(() => {
      bob = bob ? 0 : 1;
      draw();
    }, 500);
    return () => clearInterval(id);
  }, [design, scale]);

  return (
    <canvas
      ref={ref}
      width={UNITS * scale}
      height={UNITS * scale}
      className="[image-rendering:pixelated]"
    />
  );
}