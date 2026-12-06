"use client";

import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import AuthForm, { type AuthUser } from "@/components/AuthForm";
import CharacterPicker from "@/components/CharacterPicker";
import ChatInput from "@/components/ChatInput";
import OfficeGame from "@/components/OfficeGame";
import RoomMenu from "@/components/RoomMenu";
import { ROOMS, type RoomId } from "@/shared/rooms";
import type { JoinResult, RoomCounts, RoomSnapshot } from "@/shared/types";

interface Session {
  socket: Socket;
  initial: RoomSnapshot;
}
type Stage = "loading" | "auth" | "pick" | "playing";

export default function Home() {
  const [stage, setStage] = useState<Stage>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [room, setRoom] = useState<RoomId>("lounge");
  const [counts, setCounts] = useState<RoomCounts | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const toastTimer = useRef<number | null>(null);

  // Already logged in? (cookie from a previous visit)
  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (res) => {
        if (res.ok) {
          setUser(await res.json());
          setStage("pick");
        } else {
          setStage("auth");
        }
      })
      .catch(() => setStage("auth"));
  }, []);

  useEffect(() => {
    return () => {
      socketRef.current?.disconnect();
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  function flash(message: string) {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3000);
  }

  function connect(startRoom: RoomId): Promise<Session> {
    socketRef.current?.disconnect();
    return new Promise((resolve, reject) => {
      const socket = io();
      socketRef.current = socket;

      const onError = (err: Error) => {
        socket.disconnect();
        reject(
          new Error(
            err.message === "unauthorized"
              ? "Session expired. Please log in again."
              : "Cannot reach the server",
          ),
        );
      };
      socket.once("connect_error", onError);
      socket.once("connect", () => {
        socket.emit("player:join", { room: startRoom }, (res: JoinResult) => {
          socket.off("connect_error", onError);
          if (!res.ok) {
            socket.disconnect();
            reject(new Error(res.error));
            return;
          }
          resolve({
            socket,
            initial: { room: res.room, you: res.you, players: res.players, counts: res.counts },
          });
        });
      });
    });
  }

  async function enter(character: number, startRoom: RoomId): Promise<string | null> {
    setNotice(null);
    try {
      const res = await fetch("/api/character", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ character }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        if (res.status === 401) {
          setUser(null);
          setStage("auth");
        }
        return data?.error ?? "Could not save your character";
      }

      const s = await connect(startRoom);
      s.socket.on("session:replaced", () => setNotice("This account entered from another tab."));
      s.socket.on("disconnect", (reason) => {
        if (reason === "io client disconnect") return; // we left on purpose
        setSession(null);
        setStage("pick");
        setNotice((prev) => prev ?? "Connection lost. Enter again.");
      });
      s.socket.on("room:changed", (snap: RoomSnapshot) => {
        setRoom(snap.room);
        setCounts(snap.counts);
      });
      s.socket.on("rooms:counts", (c: RoomCounts) => setCounts(c));
      s.socket.on("room:error", (message: string) => flash(message));

      setRoom(s.initial.room);
      setCounts(s.initial.counts);
      setSession(s);
      setStage("playing");
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : "Something went wrong";
    }
  }

  function leave() {
    socketRef.current?.disconnect();
    setSession(null);
    setStage("pick");
  }

  async function logout() {
    socketRef.current?.disconnect();
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setSession(null);
    setUser(null);
    setNotice(null);
    setStage("auth");
  }

  if (stage === "playing" && session) {
    return (
      <main className="relative h-screen w-screen bg-[#1a1c2c]">
        <div className="absolute left-3 top-3 z-10 flex items-center gap-3 rounded bg-black/60 px-3 py-2 font-mono text-xs text-white">
          <span>
            {session.initial.you.username} · {ROOMS[room].name} · WASD/arrows to move · Enter to chat
          </span>
          <button
            onClick={(e) => {
              e.currentTarget.blur();
              leave();
            }}
            className="rounded bg-yellow-400 px-2 py-0.5 font-bold text-black"
          >
            Leave
          </button>
        </div>
        {counts && <RoomMenu socket={session.socket} current={room} counts={counts} />}
        {toast && (
          <div className="absolute left-1/2 top-16 z-10 -translate-x-1/2 rounded bg-red-500/90 px-3 py-1 font-mono text-xs text-white">
            {toast}
          </div>
        )}
        <OfficeGame socket={session.socket} initial={session.initial} />
        <ChatInput socket={session.socket} />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#1a1c2c] p-4">
      {stage === "loading" && <p className="font-mono text-white">Loading...</p>}
      {stage === "auth" && (
        <AuthForm
          onAuthed={(u) => {
            setUser(u);
            setStage("pick");
          }}
        />
      )}
      {stage === "pick" && user && (
        <CharacterPicker
          username={user.username}
          initial={user.character}
          notice={notice}
          onEnter={enter}
          onLogout={logout}
        />
      )}
    </main>
  );
}