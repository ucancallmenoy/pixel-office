"use client";

import { useEffect, useRef } from "react";
import type Phaser from "phaser";
import type { Socket } from "socket.io-client";
import type { PlayerInfo } from "@/shared/types";

interface Props {
  socket: Socket;
  you: PlayerInfo;
  players: PlayerInfo[];
}

export default function OfficeGame({ socket, you, players }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let game: Phaser.Game | undefined;
    let cancelled = false;
    import("@/game/createGame").then(({ createGame }) => {
      if (cancelled || !ref.current) return;
      game = createGame(ref.current, socket, you, players);
    });
    return () => {
      cancelled = true;
      game?.destroy(true);
    };
  }, [socket, you, players]);

  return <div ref={ref} className="h-full w-full" />;
}