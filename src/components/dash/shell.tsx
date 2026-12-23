"use client";
import * as I from "lucide-react";
import Link from "@/components/dash/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DashWait } from "@/components/site/wait";
import { Logo } from "@/components/site/logo";
import { Toaster } from "@/components/ui/sonner";
export type Item = {
  href: string;
  label: string;
  icon: string;
  badge?: number;
  exact?: boolean;
  /** Shown under the line, next to Log out. */
  foot?: boolean;
};
export type Assist = { title: string; text: string; href: string; action: string };
const Ic = ({ n, c = "size-[1.15rem]" }: { n: string; c?: string }) => {
  const C = (I as unknown as Record<string, I.LucideIcon>)[n] ?? I.Circle;
  return <C className={`${c} shrink-0`} aria-hidden />;
};
const Face = ({ name, avatar }: { name: string; avatar: string | null }) =>
  avatar ? (
    <img src={avatar} alt="" className="size-10 shrink-0 rounded-full object-cover" />
  ) : (
    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-tint font-semibold text-deep">
      {name[0]?.toUpperCase()}
    </span>
  );
export function Shell({
  title,
  items,
  name,
  avatar,
  unread,
  switches,
  assist,
  search,
  cta,
  children,
}: {
  title: string;
  items: Item[];
  name: string;
  avatar: string | null;
  unread: number;
  switches: { href: string; label: string }[];
  assist?: Assist;
  search: { action: string; placeholder: string };
  cta: { href: string; label: string };
  children: React.ReactNode;
}) {
  const p = usePathname(),
    [slim, setSlim] = useState(false),
    [open, setOpen] = useState(false),
    // The page being left. Gray shapes show at once while the next page is on its way.
    [left, setLeft] = useState<string | null>(null),
    waiting = left === p,
    box = useRef<HTMLInputElement>(null),
    on = (i: Item) => (i.exact ? p === i.href : p.startsWith(i.href)),
    hide = slim ? "lg:sr-only" : "";
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && box.current?.offsetParent) {
        e.preventDefault();
        box.current.focus();
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  useEffect(() => {
    if (!left) return;
    const t = setTimeout(() => setLeft(null), 12000);
    return () => clearTimeout(t);
  }, [left]);
  const leave = (e: React.MouseEvent) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>("a[href]");
    if (!a || a.target || a.hasAttribute("download") || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
      return;
    const u = new URL(a.href);
    if (u.origin === location.origin && /^\/(admin|dashboard)\//.test(u.pathname) && u.pathname !== p) setLeft(p);
  };
  const link = (i: Item) => (
    <li key={i.href}>
      <Link
        href={i.href}
        onClick={() => setOpen(false)}
        aria-current={on(i) ? "page" : undefined}
        title={slim ? i.label : undefined}
        className="flex min-h-11 items-center gap-3 rounded-2xl px-3.5 text-sm font-medium text-navy hover:bg-muted aria-[current=page]:bg-tint aria-[current=page]:font-semibold"
      >
        <Ic n={i.icon} />
        <span className={hide}>{i.label}</span>
        {!!i.badge && (
          <span
            className={`ml-auto rounded-full bg-muted px-2.5 text-xs leading-6 font-semibold tabular-nums ${on(i) ? "!bg-white" : ""} ${slim ? "lg:hidden" : ""}`}
          >
            {i.badge}
          </span>
        )}
      </Link>
    </li>
  );
  return (
    <div className="dash min-h-dvh lg:flex lg:gap-3 lg:p-3" onClick={leave}>
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col overflow-hidden bg-white transition-transform lg:sticky lg:top-3 lg:h-[calc(100dvh-1.5rem)] lg:w-64 lg:shrink-0 lg:translate-x-0 lg:rounded-[1.75rem] ${slim ? "lg:!w-[4.75rem]" : ""} ${open ? "translate-x-0 shadow-2xl" : "-translate-x-full"}`}
      >
        <div className="flex items-center gap-2 px-5 pt-5 pb-3">
          <Link href="/" className={slim ? "lg:hidden" : ""} aria-label="Go to the website">
            <Logo />
          </Link>
          <button
            type="button"
            className="icon-btn ml-auto lg:!hidden"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
          >
            <I.X className="size-5" />
          </button>
          <button
            type="button"
            className={`icon-btn !hidden lg:!grid ${slim ? "" : "ml-auto"}`}
            onClick={() => setSlim(!slim)}
            aria-label={slim ? "Widen menu" : "Narrow menu"}
          >
            <Ic n={slim ? "PanelLeftOpen" : "PanelLeftClose"} />
          </button>
        </div>
        <p
          className={`px-6 pt-2 pb-2 text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase ${hide}`}
        >
          {title}
        </p>
        <nav aria-label={title} className="min-h-0 flex-1 overflow-y-auto px-3 [scrollbar-width:thin]">
          <ul className="space-y-1 pb-3">{items.filter((i) => !i.foot).map(link)}</ul>
        </nav>
        <div className="px-3 pb-3">
          {assist && (
            <div
              className={`mb-2 rounded-3xl bg-cream p-4 [@media(max-height:760px)]:hidden ${slim ? "lg:hidden" : ""}`}
            >
              <p className="flex items-center gap-2 text-sm font-semibold text-navy">
                <I.Sparkles className="size-4" aria-hidden />
                {assist.title}
              </p>
              <p className="mt-1.5 text-sm leading-5 text-[#45433F]">{assist.text}</p>
              <Link
                href={assist.href}
                className="mt-3 inline-block rounded-full bg-white px-4 py-2 text-xs font-semibold text-navy hover:bg-navy hover:text-white"
              >
                {assist.action}
              </Link>
            </div>
          )}
          <ul className="space-y-1">{items.filter((i) => i.foot).map(link)}</ul>
          <div className={`mt-2 flex items-center gap-1 border-t border-border pt-3 ${slim ? "lg:flex-col" : ""}`}>
            <Link
              href="/dashboard/profile/"
              className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-1.5 hover:bg-muted"
            >
              <Face name={name} avatar={avatar} />
              <span className={`min-w-0 ${hide}`}>
                <span className="block truncate text-sm font-semibold text-navy">{name}</span>
                <span className="block truncate text-xs text-muted-foreground">Profile settings</span>
              </span>
            </Link>
            <form action="/auth/signout/" method="post">
              <button className="icon-btn" aria-label="Log out" title="Log out">
                <I.LogOut className="size-[1.15rem]" />
              </button>
            </form>
          </div>
        </div>
      </aside>
      {open && (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center gap-2 bg-[#F1EFEB]/95 px-4 py-3 backdrop-blur sm:px-5 lg:static lg:px-3 lg:pt-2">
          <button
            type="button"
            className="icon-btn bg-white lg:!hidden"
            aria-label="Open menu"
            onClick={() => setOpen(true)}
          >
            <I.Menu className="size-5" />
          </button>
          <form action={search.action} role="search" className="relative hidden max-w-sm flex-1 md:block">
            <I.Search
              className="pointer-events-none absolute top-3.5 left-4 size-[1.1rem] text-muted-foreground"
              aria-hidden
            />
            <input
              ref={box}
              name="q"
              type="search"
              aria-label={search.placeholder}
              placeholder={search.placeholder}
              className="field !h-12 !rounded-full !border-transparent !pr-16 !pl-11"
            />
            <kbd className="pointer-events-none absolute top-3 right-4 rounded-md bg-muted px-1.5 font-sans text-xs leading-6 text-muted-foreground">
              Ctrl K
            </kbd>
          </form>
          <div className="ml-auto flex items-center gap-2">
            {switches.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                className="hidden rounded-full px-3.5 py-2.5 text-sm font-semibold text-navy hover:bg-white xl:block"
              >
                {s.label}
              </Link>
            ))}
            <Link
              href="/dashboard/notifications/"
              className="icon-btn relative !size-12 bg-white"
              aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
            >
              <I.Bell className="size-5" />
              {unread > 0 && (
                <span className="absolute top-2 right-2 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[0.65rem] leading-4 font-bold text-white">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>
            <Link href={cta.href} className="btn !min-h-12 bg-navy !px-5 text-white hover:bg-black">
              <I.Plus className="size-4" aria-hidden />
              {cta.label}
            </Link>
          </div>
        </header>
        {switches.length > 0 && (
          <nav aria-label="Other dashboards" className="flex gap-1 overflow-x-auto px-3 xl:hidden">
            {switches.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                className="rounded-full px-3 py-2 text-sm font-semibold whitespace-nowrap text-navy hover:bg-white"
              >
                {s.label}
              </Link>
            ))}
          </nav>
        )}
        <main className="px-4 pt-4 pb-10 sm:px-5 lg:px-3" aria-busy={waiting}>
          {waiting && <DashWait />}
          <div hidden={waiting}>{children}</div>
        </main>
      </div>
      <Toaster position="bottom-right" />
    </div>
  );
}
