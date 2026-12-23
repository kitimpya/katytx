"use client";
import Link from "next/link";
import { ChevronDown, Menu, X } from "lucide-react";
import { INFO, NAV, type NavItem } from "@/lib/nav";
import { Icon } from "./icon";
import { LazyLink } from "./lazy-link";
export function MobileMenu({ items }: { items: NavItem[] | null }) {
  const nav = items?.length ? items : NAV;
  return (
    <details className="group lg:hidden" data-nav>
      <summary
        className="btn list-none px-3 text-navy hover:bg-muted [&::-webkit-details-marker]:hidden"
        aria-label="Menu"
      >
        <Menu className="size-6 group-open:hidden" />
        <X className="hidden size-6 group-open:block" />
      </summary>
      <nav
        aria-label="Mobile"
        className="absolute inset-x-0 top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-border bg-white px-4 pb-8 shadow-xl"
      >
        <Link href="/" className="flex items-center gap-3 border-b border-border py-3.5 font-semibold text-navy">
          <Icon name="House" className="size-5 text-primary" />
          Home
        </Link>
        {nav.map((n) =>
          n.children ? (
            <details key={n.href} className="group/i border-b border-border" name="menu">
              <summary className="flex list-none items-center gap-3 py-3.5 font-semibold text-navy [&::-webkit-details-marker]:hidden">
                <Icon name={INFO[n.href]?.icon ?? "MapPin"} className="size-5 text-primary" />
                {n.label}
                <ChevronDown className="ml-auto size-5 transition-transform group-open/i:rotate-180" aria-hidden />
              </summary>
              <ul className="grid gap-x-3 pb-3 sm:grid-cols-2">
                {[
                  ...(n.children.some((c) => c.href === n.href) || n.href === "/sitemap/"
                    ? []
                    : [{ label: `View all: ${n.label}`, href: n.href }]),
                  ...n.children,
                ].map((c) => (
                  <li key={c.href + c.label}>
                    <LazyLink href={c.href} className="flex min-h-11 items-center gap-3 rounded-lg px-1 text-[0.95rem]">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#FDECEA] text-primary">
                        <Icon name={INFO[c.href]?.icon ?? "MapPin"} className="size-4" />
                      </span>
                      {c.label}
                    </LazyLink>
                  </li>
                ))}
              </ul>
            </details>
          ) : (
            <Link
              key={n.href}
              href={n.href}
              className="flex items-center gap-3 border-b border-border py-3.5 font-semibold text-navy"
            >
              <Icon name={INFO[n.href]?.icon ?? "MapPin"} className="size-5 text-primary" />
              {n.label}
            </Link>
          ),
        )}
        <Link href="/add-business/" className="btn btn-primary mt-5 w-full">
          Add Your Business
        </Link>
      </nav>
    </details>
  );
}
