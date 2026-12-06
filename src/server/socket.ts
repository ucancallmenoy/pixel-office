import type { Server, Socket } from "socket.io";
import { z } from "zod";
import { prisma } from "./prisma";
import { COOKIE_NAME, verifySession } from "./token";
import { DIR_VEC, STEP_MS } from "../shared/office";
import { ROOMS, ROOM_IDS, isWalkable, portalAt, type RoomDef, type RoomId } from "../shared/rooms";
import type { JoinResult, PlayerInfo, RoomCounts, RoomSnapshot } from "../shared/types";

const MIN_STEP_MS = STEP_MS * 0.6; // server-side speed limit
const MIN_CHAT_MS = 700;
const MIN_ROOM_MS = 600; // minimum time between menu room changes
const PORTAL_GRACE_MS = 800; // doors are inactive briefly after you arrive (prevents bouncing back)

const channel = (id: RoomId) => `game:${id}`;

const joinSchema = z.object({ room: z.enum(ROOM_IDS).optional() });
const goSchema = z.object({ room: z.enum(ROOM_IDS) });
const moveSchema = z.object({ dir: z.enum(["NE", "SE", "SW", "NW"]) });
const chatSchema = z.object({ text: z.string().trim().min(1).max(120) });

interface Online extends PlayerInfo {
  room: RoomId;
  lastMoveAt: number;
  lastChatAt: number;
  lastRoomAt: number;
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
  const online = new Map<string, Online>(); // key: socket.id
  const userSocket = new Map<string, string>(); // accountId -> socket.id

  const inRoom = (roomId: RoomId, exceptId?: string) =>
    [...online.values()].filter((p) => p.room === roomId && p.id !== exceptId);

  const occupied = (roomId: RoomId, x: number, y: number, exceptId?: string) =>
    inRoom(roomId, exceptId).some((p) => p.x === x && p.y === y);

  const counts = (): RoomCounts => {
    const c = Object.fromEntries(ROOM_IDS.map((id) => [id, 0])) as RoomCounts;
    for (const p of online.values()) c[p.room]++;
    return c;
  };

  const snapshot = (me: Online): RoomSnapshot => ({
    room: me.room,
    you: toInfo(me),
    players: inRoom(me.room, me.id).map(toInfo),
    counts: counts(),
  });

  /** Closest free, walkable, non-door tile to `near`. */
  function findSpot(room: RoomDef, near: { x: number; y: number }, exceptId?: string) {
    let best: { x: number; y: number } | null = null;
    let bestD = Infinity;
    for (let y = 0; y < room.rows; y++)
      for (let x = 0; x < room.cols; x++) {
        if (!isWalkable(room, x, y) || portalAt(room, x, y) || occupied(room.id, x, y, exceptId)) continue;
        const d = Math.abs(x - near.x) + Math.abs(y - near.y);
        if (d < bestD) {
          best = { x, y };
          bestD = d;
        }
      }
    return best;
  }

  const randomSpawn = (room: RoomDef) => room.spawns[Math.floor(Math.random() * room.spawns.length)];

  function removePlayer(socketId: string) {
    const me = online.get(socketId);
    if (!me) return;
    online.delete(socketId);
    if (userSocket.get(me.id) === socketId) userSocket.delete(me.id);
    io.to(channel(me.room)).emit("player:left", me.id);
    io.emit("rooms:counts", counts());
  }

  /** Move a joined player to another room. Returns false if the room is full. */
  async function changeRoom(socket: Socket, me: Online, targetId: RoomId, near: { x: number; y: number }) {
    const target = ROOMS[targetId];
    const spot = inRoom(targetId).length >= target.capacity ? null : findSpot(target, near, me.id);
    if (!spot) {
      socket.emit("room:error", `${target.name} is full`);
      return false;
    }

    const oldId = me.room;
    void socket.leave(channel(oldId));
    io.to(channel(oldId)).emit("player:left", me.id);

    // All state changes happen synchronously, before the first await.
    me.room = targetId;
    me.x = spot.x;
    me.y = spot.y;
    me.dir = "SE";
    me.lastMoveAt = 0;
    me.lastRoomAt = Date.now();

    await socket.join(channel(targetId));
    if (socket.disconnected) return true;

    socket.emit("room:changed", snapshot(me));
    socket.to(channel(targetId)).emit("player:joined", toInfo(me));
    io.emit("rooms:counts", counts());
    return true;
  }

  // Identity comes ONLY from the signed session cookie.
  io.use(async (socket, next) => {
    const token = readCookie(socket.handshake.headers.cookie, COOKIE_NAME);
    const session = token ? await verifySession(token) : null;
    if (!session) return next(new Error("unauthorized"));
    socket.data.userId = session.userId;
    socket.data.username = session.username;
    next();
  });

  io.on("connection", (socket) => {
    socket.on("player:join", async (payload: unknown, ack?: (res: JoinResult) => void) => {
      const reply = typeof ack === "function" ? ack : () => {};
      if (online.has(socket.id)) return reply({ ok: false, error: "Already joined" });

      const parsed = joinSchema.safeParse(payload);
      const roomId: RoomId = (parsed.success && parsed.data.room) || "lounge";
      const room = ROOMS[roomId];

      try {
        const acc = await prisma.account.findUnique({ where: { id: socket.data.userId as string } });
        if (!acc) return reply({ ok: false, error: "Account not found" });
        if (acc.character === null) return reply({ ok: false, error: "Choose a character first" });
        if (socket.disconnected || online.has(socket.id)) return;

        // Same account in another tab: replace the old session.
        const prevId = userSocket.get(acc.id);
        if (prevId && prevId !== socket.id) {
          const prev = io.sockets.sockets.get(prevId);
          prev?.emit("session:replaced");
          removePlayer(prevId);
          prev?.disconnect(true);
        }

        if (inRoom(roomId).length >= room.capacity) return reply({ ok: false, error: `${room.name} is full` });
        const spot = findSpot(room, randomSpawn(room), acc.id);
        if (!spot) return reply({ ok: false, error: `${room.name} is full` });

        const me: Online = {
          id: acc.id,
          username: acc.username,
          character: acc.character,
          room: roomId,
          x: spot.x,
          y: spot.y,
          dir: "SE",
          lastMoveAt: 0,
          lastChatAt: 0,
          lastRoomAt: 0,
        };

        online.set(socket.id, me);
        userSocket.set(acc.id, socket.id);
        await socket.join(channel(roomId));

        reply({ ok: true, ...snapshot(me) });
        socket.to(channel(roomId)).emit("player:joined", toInfo(me));
        io.emit("rooms:counts", counts());
      } catch (err) {
        console.error("join failed", err);
        reply({ ok: false, error: "Server error, try again" });
      }
    });

    socket.on("room:go", async (payload: unknown) => {
      const me = online.get(socket.id);
      if (!me) return;
      const parsed = goSchema.safeParse(payload);
      if (!parsed.success) return;
      if (parsed.data.room === me.room || Date.now() - me.lastRoomAt < MIN_ROOM_MS) return;

      const target = ROOMS[parsed.data.room];
      await changeRoom(socket, me, target.id, randomSpawn(target));
    });

    socket.on("player:move", (payload: unknown) => {
      const me = online.get(socket.id);
      if (!me) return;
      const parsed = moveSchema.safeParse(payload);
      if (!parsed.success) return;

      const room = ROOMS[me.room];
      const { dir } = parsed.data;
      const { dx, dy } = DIR_VEC[dir];
      const nx = me.x + dx;
      const ny = me.y + dy;
      const now = Date.now();

      me.dir = dir;
      if (now - me.lastMoveAt < MIN_STEP_MS || !isWalkable(room, nx, ny) || occupied(me.room, nx, ny, me.id)) {
        socket.emit("player:corrected", { x: me.x, y: me.y, dir: me.dir });
        return;
      }

      // Stepping on a door tile sends the player to the next room.
      const portal = portalAt(room, nx, ny);
      if (portal && now - me.lastRoomAt > PORTAL_GRACE_MS) {
        me.lastMoveAt = now;
        void changeRoom(socket, me, portal.to, portal.arrive).then((ok) => {
          if (!ok) socket.emit("player:corrected", { x: me.x, y: me.y, dir: me.dir });
        });
        return;
      }

      me.x = nx;
      me.y = ny;
      me.lastMoveAt = now;
      socket.to(channel(me.room)).emit("player:moved", { id: me.id, x: nx, y: ny, dir });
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

      // Only the sender's current room hears it.
      io.to(channel(me.room)).emit("chat:message", { id: me.id, username: me.username, text });
    });

    socket.on("disconnect", () => removePlayer(socket.id));
  });
}