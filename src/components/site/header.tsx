import Link from "next/link";
import { ChevronDown, Menu, Plus, Search, X } from "lucide-react";
import { NAV, type NavItem } from "@/lib/nav";
import { AccountLink } from "./account-link";
import { LangSwitch } from "./language";
import { Logo } from "./logo";
import { SearchBox } from "./search-box";
import { NavCloser } from "./nav-closer";
export function Header({ items, name, logo }: { items: NavItem[] | null; name: string; logo: string }) {
  const nav = items?.length ? items : NAV;
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">
        Skip to content
      </a>
      <div className="wrap flex h-16 items-center gap-3">
        <Link href="/" aria-label={`${name} home`}>
          <Logo name={name} url={logo} />
        </Link>
        <div className="mx-auto hidden w-full max-w-md md:block">
          <SearchBox compact />
        </div>
        <div className="ml-auto flex items-center gap-1.5 md:ml-0">
          <Link href="/search/" className="btn px-3 text-navy hover:bg-muted md:hidden" aria-label="Search">
            <Search className="size-5" />
          </Link>
          <LangSwitch />
          <Link href="/add-business/" className="btn btn-outline hidden xl:inline-flex">
            <Plus className="size-4" aria-hidden />
            Add Your Business
          </Link>
          <AccountLink />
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
              <Link href="/" className="block border-b border-border py-3.5 font-semibold text-navy">
                Home
              </Link>
              {nav.map((n) => (
                <details key={n.href} className="group/i border-b border-border">
                  <summary className="flex list-none items-center justify-between py-3.5 font-semibold text-navy [&::-webkit-details-marker]:hidden">
                    {n.label}
                    <ChevronDown className="size-5 transition-transform group-open/i:rotate-180" aria-hidden />
                  </summary>
                  <ul className="grid grid-cols-2 gap-x-4 pb-3">
                    {(n.children ?? [n]).map((c) => (
                      <li key={c.href + c.label}>
                        <Link href={c.href} className="block py-2.5 text-[0.95rem]">
                          {c.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
              <Link href="/add-business/" className="btn btn-primary mt-5 w-full">
                Add Your Business
              </Link>
            </nav>
          </details>
        </div>
      </div>
      <nav aria-label="Main" className="hidden border-t border-border lg:block">
        <ul className="wrap flex items-center justify-between">
          <li>
            <Link href="/" className="block py-3 text-sm font-semibold text-navy hover:text-primary">
              Home
            </Link>
          </li>
          {nav.map((n, i) => (
            <li key={n.href} className="group/m relative">
              <Link
                href={n.href}
                className="flex items-center gap-1 py-3 text-sm font-semibold text-navy hover:text-primary"
              >
                {n.label}
                {n.children && <ChevronDown className="size-3.5 opacity-60" aria-hidden />}
              </Link>
              {n.children && (
                <ul
                  className={`invisible absolute top-full z-50 w-56 rounded-b-xl border border-border bg-white p-2 opacity-0 shadow-lg transition-opacity group-focus-within/m:visible group-focus-within/m:opacity-100 group-hover/m:visible group-hover/m:opacity-100 ${i > 4 ? "right-0" : "left-0"}`}
                >
                  {n.children.map((c) => (
                    <li key={c.href + c.label}>
                      <Link href={c.href} className="block rounded-lg px-3 py-2 text-sm hover:bg-muted">
                        {c.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </nav>
      <NavCloser />
    </header>
  );
}
