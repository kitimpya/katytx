import Link from "next/link";
import { FOOTER, NAV } from "@/lib/nav";
import { host, safeUrl } from "@/lib/format";
import type { Settings } from "@/lib/types";
import { Logo } from "./logo";
export function Footer({ s }: { s: Settings }) {
  const links = s.footer.links?.length ? s.footer.links : FOOTER,
    social = Object.entries(s.social).filter(([, u]) => safeUrl(u));
  return (
    <footer className="mt-20 bg-navy text-[#D9E2EC]">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo name={s.site.name} url={s.site.logo_url} light />
          <p className="mt-4 max-w-xs text-sm leading-6">
            An independent guide and business directory for Greater Katy, Texas. Not affiliated with the City of Katy.
          </p>
          {social.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-4 text-sm">
              {social.map(([k, u]) => (
                <li key={k}>
                  <a href={u} rel="noopener me" className="capitalize underline underline-offset-4 hover:text-white">
                    {k === "x" ? "X" : k || host(u)}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        {[
          ["Explore", NAV.slice(0, 5)],
          [
            "Local life",
            [
              ...NAV.slice(5),
              { label: "Jobs", href: "/jobs/" },
              { label: "Weather", href: "/weather/" },
              { label: "Prayer times", href: "/prayer-times/" },
            ],
          ],
          ["About this site", links],
        ].map(([t, l]) => (
          <nav key={t as string} aria-label={t as string}>
            <h2 className="text-sm font-bold text-white">{t as string}</h2>
            <ul className="mt-3 text-sm">
              {(l as { label: string; href: string }[]).map((x) => (
                <li key={x.href}>
                  <Link href={x.href} className="inline-block py-1.5 hover:text-white hover:underline">
                    {x.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-[#1F4468]">
        <p className="wrap py-5 text-xs leading-5">
          © {new Date().getFullYear()} {s.site.name}. Map and basic listing data ©{" "}
          <a className="underline" href="https://www.openstreetmap.org/copyright">
            OpenStreetMap contributors
          </a>{" "}
          (ODbL). Boundaries and population: U.S. Census Bureau.
        </p>
      </div>
    </footer>
  );
}
