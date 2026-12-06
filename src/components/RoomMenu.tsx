"use client";

import type { Socket } from "socket.io-client";
import { ROOMS, ROOM_IDS, type RoomId } from "@/shared/rooms";
import type { RoomCounts } from "@/shared/types";

interface Props {
  socket: Socket;
  current: RoomId;
  counts: RoomCounts;
}

export default function RoomMenu({ socket, current, counts }: Props) {
  return (
    <div className="absolute right-3 top-3 z-10 w-48 space-y-1 rounded bg-black/60 p-2 font-mono text-xs text-white">
      <div className="px-1 pb-1 text-[10px] uppercase tracking-wide text-slate-300">Rooms</div>
      {ROOM_IDS.map((id) => {
        const r = ROOMS[id];
        const active = id === current;
        return (
          <button
            key={id}
            disabled={active}
            onClick={(e) => {
              e.currentTarget.blur(); // keep keyboard focus on the game
              socket.emit("room:go", { room: id });
            }}
            className={`flex w-full items-center justify-between rounded border-2 px-2 py-1 text-left ${
              active ? "border-yellow-300 bg-[#33385c]" : "border-transparent bg-[#1a1c2c] hover:border-[#6b77b8]"
            }`}
          >
            <span>{r.name}</span>
            <span className="text-slate-300">
              {counts[id]}/{r.capacity}
            </span>
          </button>
        );
      })}
    </div>
  );
}