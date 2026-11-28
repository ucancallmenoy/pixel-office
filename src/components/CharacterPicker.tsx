"use client";

import { useState } from "react";
import { CHARACTERS } from "@/shared/characters";
import CharacterPreview from "./CharacterPreview";

interface Props {
  username: string;
  initial: number | null;
  notice: string | null;
  onEnter: (character: number) => Promise<string | null>;
  onLogout: () => void;
}

export default function CharacterPicker({ username, initial, notice, onEnter, onLogout }: Props) {
  const [selected, setSelected] = useState(initial ?? 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enter() {
    setBusy(true);
    setError(null);
    const err = await onEnter(selected);
    if (err) {
      setError(err);
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-3xl space-y-4 rounded-lg border-4 border-[#4a5385] bg-[#262a44] p-6 font-mono text-white">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Choose your character</h1>
        <button onClick={onLogout} className="text-xs text-slate-300 underline">
          Log out ({username})
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {CHARACTERS.map((c, i) => (
          <button
            key={c.name}
            type="button"
            onClick={() => setSelected(i)}
            aria-pressed={selected === i}
            className={`flex flex-col items-center rounded border-4 p-2 transition ${
              selected === i
                ? "border-yellow-300 bg-[#33385c]"
                : "border-[#4a5385] bg-[#1a1c2c] hover:border-[#6b77b8]"
            }`}
          >
            <CharacterPreview design={i} scale={4} />
            <span className="text-sm font-bold">{c.name}</span>
          </button>
        ))}
      </div>

      {(notice || error) && <p className="text-sm text-red-400">{error ?? notice}</p>}

      <button
        onClick={enter}
        disabled={busy}
        className="w-full rounded bg-yellow-400 px-3 py-2 font-bold text-black disabled:opacity-50"
      >
        {busy ? "Entering..." : `Enter office as ${CHARACTERS[selected].name}`}
      </button>
    </div>
  );
}