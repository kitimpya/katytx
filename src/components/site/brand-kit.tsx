"use client";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
export function Swatch({ name, hex, use, dark }: { name: string; hex: string; use: string; dark?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="panel overflow-hidden text-left hover:border-navy"
      onClick={() =>
        navigator.clipboard
          .writeText(hex)
          .then(() => {
            setDone(true);
            setTimeout(() => setDone(false), 1800);
          })
          .catch(() => {})
      }
    >
      <span
        className={`flex h-28 items-end justify-end border-b border-border p-3 ${dark ? "text-white" : "text-navy"}`}
        style={{ background: hex }}
      >
        {done ? <Check className="size-5" aria-hidden /> : <Copy className="size-5" aria-hidden />}
      </span>
      <span className="block p-4">
        <span className="block font-bold text-navy">{name}</span>
        <span className="block font-mono text-sm" translate="no">
          {hex}
        </span>
        <span className="mt-1 block text-sm text-muted-foreground">{use}</span>
        <span className="sr-only" role="status">
          {done ? "Copied" : ""}
        </span>
      </span>
    </button>
  );
}
