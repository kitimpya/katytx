"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
/** Thin red bar while the next page loads. Public pages keep their full HTML, so they get no gray placeholder. */
export function Progress() {
  const path = usePathname(),
    [from, setFrom] = useState<string | null>(null);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const click = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a");
      if (
        !a ||
        e.defaultPrevented ||
        e.button ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        a.target ||
        a.hasAttribute("download")
      )
        return;
      const u = new URL(a.href, window.location.href);
      if (
        u.origin !== window.location.origin ||
        u.pathname === window.location.pathname ||
        /\.\w+$|^\/api\//.test(u.pathname)
      )
        return;
      clearTimeout(t);
      const here = window.location.pathname;
      t = setTimeout(() => setFrom(here), 150);
    };
    window.addEventListener("click", click, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener("click", click, true);
    };
  }, []);
  if (from !== path) return null;
  return (
    <div role="status" aria-label="Loading" className="fixed inset-x-0 top-0 z-[60] h-1 overflow-hidden bg-tint">
      <div className="h-full w-full origin-left animate-[progress_8s_cubic-bezier(.1,.7,.2,1)_forwards] bg-primary" />
    </div>
  );
}
