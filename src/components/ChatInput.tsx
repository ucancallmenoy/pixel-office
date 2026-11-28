"use client";

import { useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";

export default function ChatInput({ socket }: { socket: Socket }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && document.activeElement !== inputRef.current) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.stopPropagation();
      const msg = text.trim();
      if (msg) socket.emit("chat:message", { text: msg });
      setText("");
      e.currentTarget.blur();
    } else if (e.key === "Escape") {
      setText("");
      e.currentTarget.blur();
    }
  }

  return (
    <input
      ref={inputRef}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onKeyDown={onKeyDown}
      maxLength={120}
      placeholder="Press Enter to chat"
      className="absolute bottom-4 left-1/2 z-10 w-80 max-w-[90vw] -translate-x-1/2 rounded border-2 border-[#4a5385] bg-[#262a44]/90 px-3 py-2 font-mono text-sm text-white outline-none placeholder:text-slate-400 focus:border-yellow-300"
    />
  );
}