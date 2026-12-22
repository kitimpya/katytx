"use client";
import { useEffect } from "react";
import { sessionId } from "@/lib/track";
export function LogSearch({ q }: { q: string }) {
  useEffect(() => {
    const t = setTimeout(() => {
      const s = sessionId();
      if (s) fetch(`/api/search/?lim=1&q=${encodeURIComponent(q)}&sid=${s}`).catch(() => {});
    }, 400);
    return () => clearTimeout(t);
  }, [q]);
  return null;
}
