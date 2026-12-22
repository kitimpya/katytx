"use client";
import { CircleUserRound, Compass, Heart, House, Map } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useSignedIn } from "@/lib/session-hint";
/** Phone menu bar. It slides away while you scroll down and comes back as soon as you scroll up. */
export function BottomNav() {
  const path = usePathname(),
    on = useSignedIn(),
    [away, setAway] = useState(false);
  useEffect(() => {
    let last = window.scrollY,
      frame = 0;
    const check = () => {
        frame = 0;
        const y = Math.max(0, window.scrollY),
          d = y - last;
        if (y < 80) setAway(false);
        else if (Math.abs(d) < 6) return;
        else setAway(d > 0);
        last = y;
      },
      scroll = () => (frame ||= requestAnimationFrame(check));
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", scroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  const items = [
    { href: "/", label: "Home", I: House, here: path === "/" },
    {
      href: "/things-to-do/",
      label: "Explore",
      I: Compass,
      here: /^\/(things-to-do|attractions|restaurants|directory|shopping|business)\//.test(path),
    },
    { href: "/map/", label: "Map", I: Map, here: path.startsWith("/map/") },
    {
      href: on ? "/dashboard/favorites/" : "/login/?next=/dashboard/favorites/",
      label: "Saved",
      I: Heart,
      here: false,
    },
    { href: on ? "/dashboard/" : "/login/", label: "Account", I: CircleUserRound, here: false },
  ];
  return (
    <nav
      aria-label="Quick links"
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(23,23,26,.07)] transition-transform duration-300 focus-within:translate-y-0 lg:hidden ${away ? "translate-y-full" : ""}`}
    >
      <ul className="mx-auto flex max-w-lg justify-between px-2 py-1.5">
        {items.map(({ href, label, I, here }) => (
          <li key={label} className="flex-1">
            <Link
              href={href}
              prefetch={label === "Home" || label === "Explore" || label === "Map" ? undefined : false}
              aria-current={here ? "page" : undefined}
              className="mx-auto flex min-h-14 max-w-[4.75rem] flex-col items-center justify-center gap-1 rounded-2xl text-xs font-semibold text-navy aria-[current=page]:bg-accent aria-[current=page]:text-primary"
            >
              <I className="size-6" aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
