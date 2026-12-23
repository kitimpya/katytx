"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
export function NavCloser() {
  const p = usePathname(),
    at = useRef(p);
  useEffect(() => {
    // Only after moving to another page. On the first page someone may already be typing.
    if (at.current === p) return;
    at.current = p;
    document.querySelectorAll("details[data-nav]").forEach((d) => d.removeAttribute("open"));
    (document.activeElement as HTMLElement | null)?.blur?.();
  }, [p]);
  return null;
}
