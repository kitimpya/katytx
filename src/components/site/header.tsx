import Link from "next/link";
import { Plus, Search } from "lucide-react";
import type { NavItem } from "@/lib/nav";
import { AccountLink } from "./account-link";
import { LangSwitch } from "./language";
import { Logo } from "./logo";
import { MegaMenu } from "./mega-menu";
import { MobileMenu } from "./mobile-menu";
import { SearchBox } from "./search-box";
import { NavCloser } from "./nav-closer";
export function Header({ items, name, logo }: { items: NavItem[] | null; name: string; logo: string }) {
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
          <MobileMenu items={items} />
        </div>
      </div>
      <MegaMenu items={items} />
      <NavCloser />
    </header>
  );
}
