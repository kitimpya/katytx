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
    // The mouse is still over the menu that was clicked. Keep it shut until the mouse leaves.
    const bar = document.querySelector<HTMLElement>("nav[data-mega]");
    if (bar?.matches(":hover")) {
      bar.dataset.shut = "";
      bar.addEventListener("mouseleave", () => delete bar.dataset.shut, { once: true });
    }
    (document.activeElement as HTMLElement | null)?.blur?.();
  }, [p]);
  return null;
}
