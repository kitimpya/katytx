"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
/** A page loaded in advance is used for this long. Next.js keeps it for five minutes. */
const KEEP = 4.5 * 60000,
  /** Private pages change more often. An older copy still opens at once, then renews itself. */
  FRESH = 20000,
  PRIVATE = /^\/(admin|dashboard)\//;
/** The address of an ordinary page on this site, or null. */
export function pageOf(a: HTMLAnchorElement, here: string) {
  if (!a.href || a.target || a.hasAttribute("download")) return null;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin || /^\/(api|auth|_next)\//.test(u.pathname) || /\.\w{2,5}$/.test(u.pathname))
    return null;
  const to = u.pathname + u.search;
  return to === here ? null : to;
}
/**
 * Loads pages before they are opened: the one under the mouse or finger at once, a menu's pages when the menu
 * opens, and the main menu while nothing else is happening.
 */
export function Preload() {
  const router = useRouter(),
    path = usePathname(),
    seen = useRef(new Map<string, number>()),
    shown = useRef(path),
    again = useRef<(() => void) | null>(null);
  useEffect(() => {
    const map = seen.current,
      save = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData,
      queue: string[] = [];
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = (to: string) => {
        if (Date.now() - (map.get(to) ?? 0) < KEEP) return false;
        map.set(to, Date.now());
        router.prefetch(to, { kind: "full" as never, onInvalidate: () => map.delete(to) });
        return true;
      },
      next = () => {
        timer = undefined;
        let to: string | undefined;
        while ((to = queue.shift()) && document.visibilityState === "visible" && !load(to));
        if (queue.length) timer = setTimeout(next, 120);
      },
      later = (root: ParentNode | null, max: number, wait = 0) => {
        if (!root || save) return;
        const here = location.pathname + location.search;
        for (const a of [...root.querySelectorAll<HTMLAnchorElement>("a[href]")].slice(0, max)) {
          const to = pageOf(a, here);
          if (to && !queue.includes(to)) queue.push(to);
        }
        timer ??= setTimeout(next, wait);
      },
      point = (e: Event) => {
        const el = e.target instanceof Element ? e.target : null,
          a = el?.closest<HTMLAnchorElement>("a[href]"),
          to = a && pageOf(a, location.pathname + location.search);
        if (to) load(to);
        // Pointing at a menu means one of its pages is likely next.
        const menu = el?.closest("[data-preload]");
        if (menu && menu !== last) {
          last = menu;
          later(menu, 40);
        }
      };
    let last: Element | null = null;
    // Tables come first: they are what the person is looking at. The number says how many links to load.
    // A whole menu is loaded at most every two minutes, to spare the server.
    let menus = 0;
    const start = () => {
      const all = [...document.querySelectorAll<HTMLElement>("[data-preload-idle]")];
      all.filter((x) => x.dataset.preloadIdle).forEach((x) => later(x, Number(x.dataset.preloadIdle)));
      if (Date.now() - menus < 120000) return;
      menus = Date.now();
      all.filter((x) => !x.dataset.preloadIdle).forEach((x) => later(x, 40));
    };
    const o = { passive: true, capture: true };
    document.addEventListener("pointerover", point, o);
    document.addEventListener("touchstart", point, o);
    document.addEventListener("focusin", point, o);
    again.current = start;
    const idle = setTimeout(() => start(), 500);
    return () => {
      document.removeEventListener("pointerover", point, o);
      document.removeEventListener("touchstart", point, o);
      document.removeEventListener("focusin", point, o);
      clearTimeout(idle);
      clearTimeout(timer);
    };
  }, [router]);
  useEffect(() => {
    if (shown.current === path) return;
    shown.current = path;
    const at = seen.current.get(path + location.search);
    const next = setTimeout(() => again.current?.(), 600);
    if (PRIVATE.test(path) && at && Date.now() - at > FRESH) router.refresh();
    return () => clearTimeout(next);
  }, [path, router]);
  return null;
}
