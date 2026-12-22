"use client";
import * as I from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/site/logo";
import { Toaster } from "@/components/ui/sonner";
export type Item = { href: string; label: string; icon: string; badge?: number; exact?: boolean; also?: string[] };
const Ic = ({ n }: { n: string }) => {
  const C = (I as unknown as Record<string, I.LucideIcon>)[n] ?? I.Circle;
  return <C className="size-[1.15rem] shrink-0" aria-hidden />;
};
export function Shell({
  title,
  items,
  name,
  avatar,
  unread,
  switches,
  children,
}: {
  title: string;
  items: Item[];
  name: string;
  avatar: string | null;
  unread: number;
  switches: { href: string; label: string }[];
  children: React.ReactNode;
}) {
  const p = usePathname(),
    [slim, setSlim] = useState(false),
    [open, setOpen] = useState(false),
    on = (i: Item) => (i.exact ? p === i.href : p.startsWith(i.href));
  const nav = (
    <nav aria-label={title} className="flex-1 overflow-y-auto px-3 pb-6">
      <ul className="space-y-0.5">
        {items.map((i) => (
          <li key={i.href}>
            <Link
              href={i.href}
              onClick={() => setOpen(false)}
              aria-current={on(i) ? "page" : undefined}
              title={i.label}
              className="flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium hover:bg-[#2C2C31] hover:text-white aria-[current=page]:bg-white aria-[current=page]:text-navy"
            >
              <Ic n={i.icon} />
              <span className={slim ? "lg:sr-only" : ""}>{i.label}</span>
              {!!i.badge && (
                <span
                  className={`ml-auto rounded-full bg-amber px-2 text-xs leading-5 font-bold text-navy ${slim ? "lg:hidden" : ""}`}
                >
                  {i.badge}
                </span>
              )}
            </Link>
          </li>
        ))}
        <li>
          <form action="/auth/signout/" method="post">
            <button className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium hover:bg-[#2C2C31] hover:text-white">
              <Ic n="LogOut" />
              <span className={slim ? "lg:sr-only" : ""}>Log out</span>
            </button>
          </form>
        </li>
      </ul>
    </nav>
  );
  return (
    <div className="min-h-dvh lg:flex">
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-navy text-[#E6E2DB] transition-transform lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 ${slim ? "lg:w-[4.25rem]" : ""} ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-16 items-center px-4">
          <Link href="/" className={slim ? "lg:w-8 lg:overflow-hidden" : ""} aria-label="Go to the website">
            <Logo light />
          </Link>
          <button
            className="ml-auto grid size-10 place-items-center lg:hidden"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
          >
            <I.X />
          </button>
        </div>
        {nav}
        <button
          onClick={() => setSlim(!slim)}
          className="hidden h-11 items-center gap-3 border-t border-[#3A3A40] px-6 text-sm hover:text-white lg:flex"
          aria-label={slim ? "Widen menu" : "Narrow menu"}
        >
          <Ic n={slim ? "PanelLeftOpen" : "PanelLeftClose"} />
          {!slim && "Narrow menu"}
        </button>
      </aside>
      {open && (
        <button
          aria-label="Close menu"
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-white px-4 sm:px-7">
          <button
            className="grid size-10 place-items-center lg:hidden"
            aria-label="Open menu"
            onClick={() => setOpen(true)}
          >
            <I.Menu />
          </button>
          <p className="font-bold text-navy">{title}</p>
          <div className="ml-auto flex items-center gap-1 sm:gap-3">
            {switches.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-primary hover:bg-muted md:block"
              >
                {s.label}
              </Link>
            ))}
            <Link
              href="/dashboard/notifications/"
              className="relative grid size-11 place-items-center rounded-lg hover:bg-muted"
              aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
            >
              <I.Bell className="size-5" />
              {unread > 0 && (
                <span className="absolute top-1 right-1 grid min-w-5 place-items-center rounded-full bg-[#B3261E] px-1 text-[0.7rem] leading-5 font-bold text-white">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>
            <Link href="/dashboard/profile/" className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-muted">
              {avatar ? (
                <img src={avatar} alt="" className="size-8 rounded-full object-cover" />
              ) : (
                <span className="grid size-8 place-items-center rounded-full bg-accent text-sm font-bold text-teal-dark">
                  {name[0]?.toUpperCase()}
                </span>
              )}
              <span className="hidden text-sm font-semibold text-navy sm:block">{name}</span>
            </Link>
          </div>
        </header>
        <main className="px-4 py-7 sm:px-7">{children}</main>
      </div>
      <Toaster position="bottom-right" />
    </div>
  );
}
