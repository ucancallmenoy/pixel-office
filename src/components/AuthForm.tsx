"use client";

import { useState } from "react";

export interface AuthUser {
  username: string;
  character: number | null;
}

export default function AuthForm({ onAuthed }: { onAuthed: (u: AuthUser) => void }) {
  const [mode, setMode] = useState<"login" | "register">("register");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Something went wrong");
        return;
      }
      onAuthed(data as AuthUser);
    } catch {
      setError("Cannot reach the server");
    } finally {
      setLoading(false);
    }
  }

  const input =
    "w-full rounded border-2 border-[#4a5385] bg-[#1a1c2c] px-3 py-2 outline-none focus:border-yellow-300";

  return (
    <form
      onSubmit={submit}
      className="w-full max-w-sm space-y-4 rounded-lg border-4 border-[#4a5385] bg-[#262a44] p-6 font-mono text-white"
    >
      <h1 className="text-2xl font-bold">Pixel Office</h1>
      <div className="grid grid-cols-2 gap-2 text-sm">
        {(["register", "login"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setError(null);
            }}
            className={`rounded px-3 py-2 font-bold ${
              mode === m ? "bg-yellow-400 text-black" : "bg-[#1a1c2c] text-slate-300"
            }`}
          >
            {m === "register" ? "Create account" : "Log in"}
          </button>
        ))}
      </div>
      <input
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        maxLength={16}
        placeholder="username"
        autoComplete="username"
        autoFocus
        className={input}
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        maxLength={72}
        placeholder={mode === "register" ? "password (8+ characters)" : "password"}
        autoComplete={mode === "register" ? "new-password" : "current-password"}
        className={input}
      />
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button
        disabled={loading || username.trim().length < 3 || password.length < 1}
        className="w-full rounded bg-yellow-400 px-3 py-2 font-bold text-black disabled:opacity-50"
      >
        {loading ? "Please wait..." : mode === "register" ? "Create account" : "Log in"}
      </button>
    </form>
  );
}