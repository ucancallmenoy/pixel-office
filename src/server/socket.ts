import type { Server } from "socket.io";
import { z } from "zod";
import { prisma } from "./prisma";
import { COOKIE_NAME, verifySession } from "./token";
import { COLS, ROWS, DIR_VEC, SPAWNS, STEP_MS, isWalkable } from "../shared/office";
import type { JoinResult, PlayerInfo } from "../shared/types";

const ROOM = "game:office";
const MAX_PLAYERS = 30;
const MIN_STEP_MS = STEP_MS * 0.6;
const MIN_CHAT_MS = 700;

const moveSchema = z.object({ dir: z.enum(["NE", "SE", "SW", "NW"]) });
const chatSchema = z.object({ text: z.string().trim().min(1).max(120) });

interface Online extends PlayerInfo {
  lastMoveAt: number;
  lastChatAt: number;
}

const toInfo = (p: Online): PlayerInfo => ({
  id: p.id,
  username: p.username,
  character: p.character,
  x: p.x,
  y: p.y,
  dir: p.dir,
});

function readCookie(header: string | undefined, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i === -1 || part.slice(0, i).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(i + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}

export function registerSocketHandlers(io: Server) {
  const online = new Map<string, Online>();
  const userSocket = new Map<string, string>();

  const occupied = (x: number, y: number, exceptId?: string) =>
    [...online.values()].some((p) => p.id !== exceptId && p.x === x && p.y === y);

  function pickSpawn() {
    const free = SPAWNS.find((s) => !occupied(s.x, s.y));
    if (free) return free;
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) if (isWalkable(x, y) && !occupied(x, y)) return { x, y };
    return null;
  }

  function removePlayer(socketId: string) {
    const me = online.get(socketId);
    if (!me) return;
    online.delete(socketId);
    if (userSocket.get(me.id) === socketId) userSocket.delete(me.id);
    io.to(ROOM).emit("player:left", me.id);
  }

  io.use(async (socket, next) => {
    const token = readCookie(socket.handshake.headers.cookie, COOKIE_NAME);
    const session = token ? await verifySession(token) : null;
    if (!session) return next(new Error("unauthorized"));
    socket.data.userId = session.userId;
    socket.data.username = session.username;
    next();
  });

  io.on("connection", (socket) => {
    socket.on("player:join", async (_payload: unknown, ack?: (res: JoinResult) => void) => {
      const reply = typeof ack === "function" ? ack : () => {};
      if (online.has(socket.id)) return reply({ ok: false, error: "Already joined" });

      try {
        const acc = await prisma.account.findUnique({ where: { id: socket.data.userId as string } });
        if (!acc) return reply({ ok: false, error: "Account not found" });
        if (acc.character === null) return reply({ ok: false, error: "Choose a character first" });
        if (socket.disconnected || online.has(socket.id)) return;

        const prevId = userSocket.get(acc.id);
        if (prevId && prevId !== socket.id) {
          const prev = io.sockets.sockets.get(prevId);
          prev?.emit("session:replaced");
          removePlayer(prevId);
          prev?.disconnect(true);
        }

        if (online.size >= MAX_PLAYERS) return reply({ ok: false, error: "Office is full" });
        const spawn = pickSpawn();
        if (!spawn) return reply({ ok: false, error: "Office is full" });

        const me: Online = {
          id: acc.id,
          username: acc.username,
          character: acc.character,
          x: spawn.x,
          y: spawn.y,
          dir: "SE",
          lastMoveAt: 0,
          lastChatAt: 0,
        };

        const others = [...online.values()].map(toInfo);
        online.set(socket.id, me);
        userSocket.set(acc.id, socket.id);
        await socket.join(ROOM);

        const info = toInfo(me);
        reply({ ok: true, you: info, players: others });
        socket.to(ROOM).emit("player:joined", info);
      } catch (err) {
        console.error("join failed", err);
        reply({ ok: false, error: "Server error, try again" });
      }
    });

    socket.on("player:move", (payload: unknown) => {
      const me = online.get(socket.id);
      if (!me) return;
      const parsed = moveSchema.safeParse(payload);
      if (!parsed.success) return;

      const { dir } = parsed.data;
      const { dx, dy } = DIR_VEC[dir];
      const nx = me.x + dx;
      const ny = me.y + dy;
      const now = Date.now();

      me.dir = dir;
      if (now - me.lastMoveAt < MIN_STEP_MS || !isWalkable(nx, ny) || occupied(nx, ny, me.id)) {
        socket.emit("player:corrected", { x: me.x, y: me.y, dir: me.dir });
        return;
      }

      me.x = nx;
      me.y = ny;
      me.lastMoveAt = now;
      socket.to(ROOM).emit("player:moved", { id: me.id, x: nx, y: ny, dir });
    });

    socket.on("chat:message", (payload: unknown) => {
      const me = online.get(socket.id);
      if (!me) return;
      const parsed = chatSchema.safeParse(payload);
      if (!parsed.success) return;

      const now = Date.now();
      if (now - me.lastChatAt < MIN_CHAT_MS) return;
      me.lastChatAt = now;

      const text = parsed.data.text
        .replace(/[\u0000-\u001f\u007f]/g, "")
        .replace(/\s+/g, " ")
        .trim();
      if (!text) return;

      io.to(ROOM).emit("chat:message", { id: me.id, username: me.username, text });
    });

    socket.on("disconnect", () => removePlayer(socket.id));
  });
}