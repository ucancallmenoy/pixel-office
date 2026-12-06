import type { Dir } from "./office";
import type { RoomId } from "./rooms";

export interface PlayerInfo {
  id: string;
  username: string;
  character: number; // index into CHARACTERS
  x: number;
  y: number;
  dir: Dir;
}

export type RoomCounts = Record<RoomId, number>;

export interface RoomSnapshot {
  room: RoomId;
  you: PlayerInfo;
  players: PlayerInfo[]; // everyone else in the room
  counts: RoomCounts;
}

export type JoinResult = ({ ok: true } & RoomSnapshot) | { ok: false; error: string };