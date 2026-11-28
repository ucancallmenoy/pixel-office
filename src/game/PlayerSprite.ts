import type Phaser from "phaser";
import { STEP_MS, type Dir } from "@/shared/office";
import type { PlayerInfo } from "@/shared/types";
import { CHAR_H, drawCharacter } from "./drawCharacter";
import { toScreen } from "./iso";

const WALK = [1, 2, 3, 2];
const BUBBLE_MS = 10000;
const MAX_BUBBLES = 4;

type Bubble = {
  box: Phaser.GameObjects.Container;
  h: number;
  timer: Phaser.Time.TimerEvent;
};

export class PlayerSprite {
  readonly container: Phaser.GameObjects.Container;
  private gfx: Phaser.GameObjects.Graphics;
  gx: number;
  gy: number;
  toX: number;
  toY: number;
  private fromX: number;
  private fromY: number;
  private t = 1;
  private dir: Dir;
  private clock = 0;
  private drawnKey = "";
  private bubbles: Bubble[] = [];

  constructor(private scene: Phaser.Scene, private info: PlayerInfo, isMe: boolean) {
    this.gx = this.fromX = this.toX = info.x;
    this.gy = this.fromY = this.toY = info.y;
    this.dir = info.dir;
    this.gfx = scene.add.graphics();
    const label = scene.add
      .text(0, -CHAR_H - 8, info.username, {
        fontFamily: "monospace",
        fontSize: "12px",
        color: isMe ? "#ffe066" : "#ffffff",
        stroke: "#000000",
        strokeThickness: 3,
      })
      .setOrigin(0.5, 1);
    this.container = scene.add.container(0, 0, [this.gfx, label]);
    this.render(0, 0);
    this.place();
  }

  get moving() {
    return this.t < 1;
  }

  face(dir: Dir) {
    this.dir = dir;
  }

  moveTo(x: number, y: number, dir: Dir) {
    this.fromX = this.gx;
    this.fromY = this.gy;
    this.toX = x;
    this.toY = y;
    this.t = 0;
    this.dir = dir;
  }

  snapTo(x: number, y: number, dir: Dir) {
    this.gx = this.fromX = this.toX = x;
    this.gy = this.fromY = this.toY = y;
    this.t = 1;
    this.dir = dir;
  }

  update(delta: number) {
    this.clock += delta;
    if (this.t < 1) {
      this.t = Math.min(1, this.t + delta / STEP_MS);
      this.gx = this.fromX + (this.toX - this.fromX) * this.t;
      this.gy = this.fromY + (this.toY - this.fromY) * this.t;
    }
    const walking = this.t < 1;
    const step = walking ? WALK[Math.floor(this.clock / 110) % 4] : 0;
    const bob = !walking && Math.floor(this.clock / 500) % 2 === 1 ? 1 : 0;
    this.render(step, bob);
    this.place();
  }

  private render(step: number, bob: number) {
    const key = `${this.dir}-${step}-${bob}`;
    if (key === this.drawnKey) return;
    this.drawnKey = key;
    drawCharacter(this.gfx, this.info.character, this.dir, step, bob);
    this.gfx.scaleX = this.dir === "SW" || this.dir === "NW" ? -1 : 1;
  }

  private place() {
    const p = toScreen(this.gx, this.gy);
    this.container.setPosition(p.x, p.y);
    this.container.setDepth((this.gx + this.gy) * 10 + 5);
  }

  say(text: string) {
    const label = this.scene.add
      .text(0, -5, text, {
        fontFamily: "monospace",
        fontSize: "12px",
        color: "#1a1c2c",
        align: "center",
        wordWrap: { width: 150 },
      })
      .setOrigin(0.5, 1);
    const w = label.width + 14;
    const h = label.height + 10;
    const bg = this.scene.add.graphics();
    bg.fillStyle(0xffffff, 1);
    bg.fillRoundedRect(-w / 2, -h, w, h, 6);
    bg.lineStyle(2, 0x1a1c2c, 1);
    bg.strokeRoundedRect(-w / 2, -h, w, h, 6);

    const box = this.scene.add.container(0, 0, [bg, label]);
    this.container.add(box);

    const entry: Bubble = {
      box,
      h,
      timer: this.scene.time.delayedCall(BUBBLE_MS, () => this.removeBubble(entry)),
    };
    this.bubbles.push(entry);

    while (this.bubbles.length > MAX_BUBBLES) this.removeBubble(this.bubbles[0]);
    this.layoutBubbles();
  }

  private layoutBubbles() {
    let y = -CHAR_H - 28;
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.box.setY(y);
      y -= b.h + 4;
    }
  }

  private removeBubble(entry: Bubble) {
    const i = this.bubbles.indexOf(entry);
    if (i === -1) return;
    entry.timer.remove(false);
    entry.box.destroy();
    this.bubbles.splice(i, 1);
    this.layoutBubbles();
  }

  private clearBubbles() {
    for (const b of this.bubbles) {
      b.timer.remove(false);
      b.box.destroy();
    }
    this.bubbles = [];
  }

  destroy() {
    this.clearBubbles();
    this.container.destroy();
  }
}