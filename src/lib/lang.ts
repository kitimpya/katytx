"use client";
import { useSyncExternalStore } from "react";
export type Lang = "en" | "es";
const KEY = "ekt-lang",
  EVENT = "ekt-lang";
let memory: Lang | null = null;
/** The visitor's choice. A link ending in ?lang=es also sets it. English is the default. */
export function readLang(): Lang {
  if (memory) return memory;
  let v: string | null = null;
  try {
    v = new URLSearchParams(window.location.search).get("lang");
    if (v === "es" || v === "en") localStorage.setItem(KEY, v);
    else v = localStorage.getItem(KEY);
  } catch {
    /* storage can be blocked; the choice then lasts for this page only */
  }
  return (memory = v === "es" ? "es" : "en");
}
export function setLang(l: Lang) {
  memory = l;
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* see above */
  }
  window.dispatchEvent(new Event(EVENT));
}
export const useLang = () =>
  useSyncExternalStore<Lang>(
    (f) => {
      window.addEventListener(EVENT, f);
      return () => window.removeEventListener(EVENT, f);
    },
    readLang,
    () => "en",
  );
