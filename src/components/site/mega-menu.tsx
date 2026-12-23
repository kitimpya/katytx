"use client";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { useSyncExternalStore } from "react";
import { INFO, NAV, PROMO, type NavChild, type NavItem } from "@/lib/nav";
import { Icon } from "./icon";
import { LazyLink } from "./lazy-link";
const groups = (l: NavChild[]) => {
  const m = new Map<string, NavChild[]>();
  for (const x of l) m.set(INFO[x.href]?.group ?? "", [...(m.get(INFO[x.href]?.group ?? "") ?? []), x]);
  return [...m];
};
const TITLE: Record<string, string> = {
  "/directory/": "Popular categories",
  "/zip-codes/": "Katy ZIP codes",
  "/things-to-do/": "Popular ideas",
  "/events/": "By season",
  "/travel/": "Trips and transport",
  "/living/": "Life in Katy",
};
function Entry({ x }: { x: NavChild }) {
  const i = INFO[x.href];
  return (
    <li>
      <LazyLink href={x.href} className="group/e flex items-center gap-3 rounded-xl p-2.5 hover:bg-muted">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#FDECEA] text-primary group-hover/e:bg-primary group-hover/e:text-white">
          <Icon name={i?.icon ?? "MapPin"} className="size-5" />
        </span>
        <span className="min-w-0">
          <span className="block text-sm leading-5 font-bold text-navy">{x.label}</span>
          {i?.text && <span className="block text-[0.8125rem] leading-5 text-muted-foreground">{i.text}</span>}
        </span>
      </LazyLink>
    </li>
  );
}
function Panel({ n }: { n: NavItem }) {
  const g = groups(n.children!),
    promo = PROMO[n.href] ?? PROMO["/directory/"],
    split = g.length > 1;
  return (
    <div className="mega-panel absolute inset-x-0 top-full z-50">
      <div className="wrap">
        <div className="rounded-b-2xl border border-t-0 border-border bg-white p-6 shadow-[0_24px_48px_-16px_rgba(23,23,26,.28)]">
          <div className="grid grid-cols-[1fr_16.5rem] gap-6">
            <div className={split ? "grid grid-cols-2 gap-6" : ""}>
              {g.map(([t, l]) => (
                <div key={t}>
                  <p className="px-2.5 pb-2 text-sm font-bold text-muted-foreground">{t || TITLE[n.href] || n.label}</p>
                  <ul className={`grid gap-1 ${split ? "grid-cols-1 xl:grid-cols-2" : "grid-cols-2 xl:grid-cols-3"}`}>
                    {l.map((x) => (
                      <Entry key={x.href + x.label} x={x} />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="relative flex flex-col overflow-hidden rounded-xl bg-primary p-5 text-white">
              <Icon
                name={INFO[n.href]?.icon ?? "Store"}
                className="pointer-events-none absolute -top-5 -right-5 size-28 opacity-15"
              />
              <p className="relative text-lg leading-6 font-extrabold">{promo.title}</p>
              <p className="relative mt-2 mb-6 text-sm leading-5">{promo.text}</p>
              <LazyLink
                href={promo.href}
                className="btn relative mt-auto self-start bg-white text-navy hover:bg-[#FFEFD2]"
              >
                {promo.cta}
                <ArrowRight className="size-4" aria-hidden />
              </LazyLink>
            </div>
          </div>
          <p className="mt-5 border-t border-border pt-4">
            <LazyLink
              href={n.href}
              className="inline-flex items-center gap-1.5 px-2.5 text-sm font-bold text-primary hover:underline"
            >
              {n.href === "/sitemap/" ? "See every page" : `View all: ${n.label}`}
              <ArrowRight className="size-4" aria-hidden />
            </LazyLink>
          </p>
        </div>
      </div>
    </div>
  );
}
const never = () => () => {};
/**
 * Wide-screen menu. It opens with the mouse, with a tap and with the Tab key.
 * The panels are made in the browser, so they are not repeated in the file of every page.
 */
export function MegaMenu({ items }: { items: NavItem[] | null }) {
  const nav = items?.length ? items : NAV,
    ready = useSyncExternalStore(
      never,
      () => true,
      () => false,
    );
  return (
    <nav aria-label="Main" data-mega className="relative hidden border-t border-border lg:block">
      <ul className="wrap flex items-stretch justify-between">
        {[{ label: "Home", href: "/" } as NavItem, ...nav].map((n) => (
          <li key={n.href + n.label} className="mega-item" data-preload>
            <Link
              href={n.href}
              prefetch={n.children ? undefined : null}
              className="mega-top flex h-full items-center gap-1 border-b-2 border-transparent py-3 text-[0.8125rem] font-semibold whitespace-nowrap text-navy hover:text-primary xl:gap-1.5 xl:text-sm"
            >
              <Icon
                name={n.href === "/" ? "House" : (INFO[n.href]?.icon ?? "MapPin")}
                className="hidden size-4 text-primary xl:block"
              />
              {n.label}
              {n.children && <ChevronDown className="size-3.5 opacity-60" aria-hidden />}
            </Link>
            {ready && n.children && <Panel n={n} />}
          </li>
        ))}
      </ul>
    </nav>
  );
}
