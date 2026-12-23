"use client";
import * as I from "lucide-react";
import Link from "@/components/dash/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Preload } from "@/components/site/preload";
import { DashWait } from "@/components/site/wait";
import { Logo } from "@/components/site/logo";
import { Toaster } from "@/components/ui/sonner";
export type Item = {
  href: string;
  label: string;
  icon: string;
  badge?: number;
  exact?: boolean;
  /** Heading this link belongs under. */
  group?: string;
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
    <img src={avatar} alt="" className="size-9 shrink-0 rounded-full object-cover" />
  ) : (
    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-white">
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
    soon = useRef<ReturnType<typeof setTimeout>>(undefined),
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
  useEffect(() => () => clearTimeout(soon.current), [p]);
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
    // A page that is already loaded opens at once. The gray shapes are only for one that is not.
    if (u.origin === location.origin && /^\/(admin|dashboard)\//.test(u.pathname) && u.pathname !== p) {
      clearTimeout(soon.current);
      soon.current = setTimeout(() => setLeft(p), 120);
    }
  };
  const groups = items
    .filter((i) => !i.foot)
    .reduce<[string, Item[]][]>((a, i) => {
      const g = i.group ?? "",
        l = a.find(([k]) => k === g);
      if (l) l[1].push(i);
      else a.push([g, [i]]);
      return a;
    }, []);
  const link = (i: Item) => (
    <li key={i.href}>
      <Link
        href={i.href}
        onClick={() => setOpen(false)}
        aria-current={on(i) ? "page" : undefined}
        title={slim ? i.label : undefined}
        className={`group/i relative flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-[#CBC9C5] hover:bg-white/8 hover:text-white aria-[current=page]:bg-white/12 aria-[current=page]:font-semibold aria-[current=page]:text-white lg:min-h-9 ${slim ? "lg:justify-center lg:px-0" : ""}`}
      >
        <span className="text-[#918F8B] group-hover/i:text-white group-aria-[current=page]/i:text-[#FF6A70]">
          <Ic n={i.icon} c="size-4" />
        </span>
        <span className={hide}>{i.label}</span>
        {!!i.badge && (
          <span
            className={`ml-auto min-w-5 rounded-full bg-primary px-1.5 text-center text-[0.7rem] leading-5 font-bold text-white tabular-nums ${slim ? "lg:hidden" : ""}`}
          >
            {i.badge > 99 ? "99+" : i.badge}
          </span>
        )}
      </Link>
    </li>
  );
  return (
    <div className="dash min-h-dvh lg:flex" onClick={leave}>
      <aside
        data-preload
        data-preload-idle
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col overflow-hidden bg-navy text-white transition-transform lg:sticky lg:top-0 lg:h-dvh lg:w-60 lg:shrink-0 lg:translate-x-0 ${slim ? "lg:!w-16" : ""} ${open ? "translate-x-0 shadow-2xl" : "-translate-x-full"}`}
      >
        <div className={`flex h-16 shrink-0 items-center gap-2 px-4 ${slim ? "lg:justify-center lg:px-0" : ""}`}>
          <Link href="/" className={slim ? "lg:hidden" : ""} aria-label="Go to the website">
            <Logo light />
          </Link>
          <button
            type="button"
            className="icon-btn ml-auto !text-white hover:!bg-white/10 lg:!hidden"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
          >
            <I.X className="size-5" />
          </button>
          <button
            type="button"
            className={`icon-btn !hidden !text-[#A5A3A0] hover:!bg-white/10 hover:!text-white lg:!grid ${slim ? "" : "ml-auto"}`}
            onClick={() => setSlim(!slim)}
            aria-label={slim ? "Widen menu" : "Narrow menu"}
          >
            <Ic n={slim ? "PanelLeftOpen" : "PanelLeftClose"} />
          </button>
        </div>
        <nav
          aria-label={title}
          className="min-h-0 flex-1 overflow-y-auto px-3 pt-1 pb-4 [scrollbar-color:#3A3A40_transparent] [scrollbar-width:thin]"
        >
          {groups.map(([g, l]) => (
            <div key={g} className="mb-4">
              {g && <p className={`px-3 pb-1 text-xs font-semibold text-[#8E8C88] ${hide}`}>{g}</p>}
              <ul className="space-y-0.5">{l.map(link)}</ul>
            </div>
          ))}
          {assist && (
            <div className={`rounded-lg border border-white/12 p-3.5 ${slim ? "lg:hidden" : ""}`}>
              <p className="text-sm font-semibold text-white">{assist.title}</p>
              <p className="mt-1 text-[0.8125rem] leading-5 text-[#B9B7B3]">{assist.text}</p>
              <Link
                href={assist.href}
                className="mt-2.5 inline-block rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-cream"
              >
                {assist.action}
              </Link>
            </div>
          )}
        </nav>
        <div className="shrink-0 border-t border-white/10 p-3">
          <ul className="space-y-0.5">{items.filter((i) => i.foot).map(link)}</ul>
          <div className={`mt-1 flex items-center gap-1 ${slim ? "lg:flex-col" : ""}`}>
            <Link
              href="/dashboard/profile/"
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1.5 hover:bg-white/8"
            >
              <Face name={name} avatar={avatar} />
              <span className={`min-w-0 ${hide}`}>
                <span className="block truncate text-sm font-semibold text-white">{name}</span>
                <span className="block truncate text-xs text-[#A5A3A0]">{title}</span>
              </span>
            </Link>
            <form action="/auth/signout/" method="post">
              <button
                className="icon-btn !text-[#A5A3A0] hover:!bg-white/10 hover:!text-white"
                aria-label="Log out"
                title="Log out"
              >
                <I.LogOut className="size-4" />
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
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-border bg-white px-4 lg:px-8">
          <button
            type="button"
            className="icon-btn -ml-2 lg:!hidden"
            aria-label="Open menu"
            onClick={() => setOpen(true)}
          >
            <I.Menu className="size-5" />
          </button>
          <form action={search.action} role="search" className="relative hidden max-w-sm flex-1 md:block">
            <I.Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" aria-hidden />
            <input
              ref={box}
              name="q"
              type="search"
              aria-label={search.placeholder}
              placeholder={search.placeholder}
              className="field !h-10 !border-transparent !bg-muted !pr-16 !pl-9 focus:!bg-white"
            />
            <kbd className="pointer-events-none absolute top-2 right-2 rounded border border-border bg-white px-1.5 font-sans text-xs leading-[1.4rem] text-muted-foreground">
              Ctrl K
            </kbd>
          </form>
          <div className="ml-auto flex items-center gap-2">
            {switches.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-navy hover:bg-muted xl:block"
              >
                {s.label}
              </Link>
            ))}
            <Link
              href="/dashboard/notifications/"
              className="icon-btn relative"
              aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
            >
              <I.Bell className="size-5" />
              {unread > 0 && (
                <span className="absolute top-1 right-1 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[0.65rem] leading-4 font-bold text-white">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>
            <Link href={cta.href} className="btn btn-primary !min-h-10">
              <I.Plus className="size-4" aria-hidden />
              {cta.label}
            </Link>
          </div>
        </header>
        {switches.length > 0 && (
          <nav
            aria-label="Other dashboards"
            className="flex gap-1 overflow-x-auto border-b border-border bg-white px-2 py-1 xl:hidden"
          >
            {switches.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                className="rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap text-navy hover:bg-muted"
              >
                {s.label}
              </Link>
            ))}
          </nav>
        )}
        <main className="mx-auto w-full max-w-[90rem] px-4 pt-6 pb-14 lg:px-8 lg:pt-8" aria-busy={waiting}>
          {waiting && <DashWait />}
          <div hidden={waiting}>{children}</div>
        </main>
      </div>
      <Preload />
      <Toaster position="bottom-right" />
    </div>
  );
}
