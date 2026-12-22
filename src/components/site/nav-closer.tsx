"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
export function NavCloser() {
  const p = usePathname();
  useEffect(() => {
    document.querySelectorAll("details[data-nav]").forEach((d) => d.removeAttribute("open"));
    (document.activeElement as HTMLElement | null)?.blur?.();
  }, [p]);
  return null;
}
