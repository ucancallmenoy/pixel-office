"use client";

import { useEffect, useRef } from "react";
import type Phaser from "phaser";
import type { Socket } from "socket.io-client";
import type { RoomSnapshot } from "@/shared/types";

interface Props {
  socket: Socket;
  initial: RoomSnapshot; // only used for the first room; later rooms arrive through the socket
}

export default function OfficeGame({ socket, initial }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const initialRef = useRef(initial);

  useEffect(() => {
    let game: Phaser.Game | undefined;
    let cancelled = false;
    import("@/game/createGame").then(({ createGame }) => {
      if (cancelled || !ref.current) return;
      game = createGame(ref.current, socket, initialRef.current);
    });
    return () => {
      cancelled = true;
      game?.destroy(true);
    };
  }, [socket]);

  return <div ref={ref} className="h-full w-full" />;
}