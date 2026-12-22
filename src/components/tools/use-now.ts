"use client";
import { useEffect, useState } from "react";
export function useNow(ms = 1000) {
  const [n, set] = useState<number | null>(null);
  useEffect(() => {
    const f = () => set(Date.now());
    const a = setTimeout(f, 0),
      t = setInterval(f, ms);
    return () => {
      clearTimeout(a);
      clearInterval(t);
    };
  }, [ms]);
  return n;
}
