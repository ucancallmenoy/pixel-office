import Phaser from "phaser";
import type { Socket } from "socket.io-client";
import { DIR_VEC, isWalkable, type Dir } from "@/shared/office";
import type { PlayerInfo } from "@/shared/types";
import { drawRoom } from "./drawRoom";
import { GAME_H, GAME_W } from "./iso";
import { PlayerSprite } from "./PlayerSprite";

const KEY_DIRS: Record<string, Dir> = {
  KeyW: "NE", ArrowUp: "NE",
  KeyD: "SE", ArrowRight: "SE",
  KeyS: "SW", ArrowDown: "SW",
  KeyA: "NW", ArrowLeft: "NW",
};

interface Deps {
  socket: Socket;
  you: PlayerInfo;
  players: PlayerInfo[];
}

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement;

class OfficeScene extends Phaser.Scene {
  private sprites = new Map<string, PlayerSprite>();
  private held: Dir[] = [];
  private cleanups: Array<() => void> = [];

  constructor(private deps: Deps) {
    super("office");
  }

  create() {
    const { socket, you, players } = this.deps;
    drawRoom(this);
    for (const p of [you, ...players]) this.addPlayer(p);

    const onDown = (e: KeyboardEvent) => {
      if (isTyping(e.target)) {
        this.held = [];
        return;
      }
      const d = KEY_DIRS[e.code];
      if (!d) return;
      e.preventDefault();
      if (!this.held.includes(d)) this.held.push(d);
    };
    const onUp = (e: KeyboardEvent) => {
      const d = KEY_DIRS[e.code];
      if (d) this.held = this.held.filter((x) => x !== d);
    };
    const onBlur = () => (this.held = []);
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);

    const onJoined = (p: PlayerInfo) => this.addPlayer(p);
    const onLeft = (id: string) => {
      this.sprites.get(id)?.destroy();
      this.sprites.delete(id);
    };
    const onMoved = (m: { id: string; x: number; y: number; dir: Dir }) =>
      this.sprites.get(m.id)?.moveTo(m.x, m.y, m.dir);
    const onCorrected = (m: { x: number; y: number; dir: Dir }) =>
      this.sprites.get(you.id)?.snapTo(m.x, m.y, m.dir);
    const onChat = (m: { id: string; text: string }) => this.sprites.get(m.id)?.say(m.text);

    socket.on("player:joined", onJoined);
    socket.on("player:left", onLeft);
    socket.on("player:moved", onMoved);
    socket.on("player:corrected", onCorrected);
    socket.on("chat:message", onChat);

    this.cleanups.push(() => {
      socket.off("player:joined", onJoined);
      socket.off("player:left", onLeft);
      socket.off("player:moved", onMoved);
      socket.off("player:corrected", onCorrected);
      socket.off("chat:message", onChat);
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
    });
    const run = () => {
      this.cleanups.forEach((fn) => fn());
      this.cleanups = [];
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, run);
    this.events.once(Phaser.Scenes.Events.DESTROY, run);
  }

  private addPlayer(p: PlayerInfo) {
    if (this.sprites.has(p.id)) return;
    this.sprites.set(p.id, new PlayerSprite(this, p, p.id === this.deps.you.id));
  }

  private isOccupied(x: number, y: number, self: PlayerSprite) {
    for (const s of this.sprites.values()) if (s !== self && s.toX === x && s.toY === y) return true;
    return false;
  }

  update(_time: number, delta: number) {
    for (const s of this.sprites.values()) s.update(delta);

    const me = this.sprites.get(this.deps.you.id);
    const dir = this.held[this.held.length - 1];
    if (!me || me.moving || !dir) return;

    const { dx, dy } = DIR_VEC[dir];
    const nx = me.toX + dx;
    const ny = me.toY + dy;
    me.face(dir);
    if (!isWalkable(nx, ny) || this.isOccupied(nx, ny, me)) return;

    me.moveTo(nx, ny, dir);
    this.deps.socket.emit("player:move", { dir });
  }
}

export function createGame(parent: HTMLElement, socket: Socket, you: PlayerInfo, players: PlayerInfo[]) {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: GAME_W,
    height: GAME_H,
    pixelArt: true,
    roundPixels: true,
    backgroundColor: "#1a1c2c",
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  });
  game.scene.add("office", new OfficeScene({ socket, you, players }), true);
  return game;
}