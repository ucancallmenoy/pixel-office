import type { Dir } from "./office";

export interface PlayerInfo {
  id: string;
  username: string;
  character: number;
  x: number;
  y: number;
  dir: Dir;
}

export type JoinResult =
  | { ok: true; you: PlayerInfo; players: PlayerInfo[] }
  | { ok: false; error: string };