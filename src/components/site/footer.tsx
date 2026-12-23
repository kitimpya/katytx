import { getCounts, getTotal } from "@/lib/data";
import { FOOTER, FOOT_COLUMNS } from "@/lib/nav";
import { host, safeUrl } from "@/lib/format";
import type { Settings } from "@/lib/types";
import { Icon } from "./icon";
import { LangSwitch } from "./language";
import { LazyLink } from "./lazy-link";
import { Logo } from "./logo";
import { NewsletterForm } from "./newsletter";
const ICON: Record<string, string> = {
  facebook: "facebook.svg",
  instagram: "instagram.png",
  x: "x.svg",
  youtube: "youtube.svg",
  tiktok: "tiktok.svg",
  linkedin: "linkedin.svg",
  pinterest: "pinterest.svg",
  threads: "threads.svg",
  whatsapp: "whatsapp.svg",
};
const NAMES: Record<string, string> = {
  x: "X",
  youtube: "YouTube",
  tiktok: "TikTok",
  linkedin: "LinkedIn",
  whatsapp: "WhatsApp",
};
const ALL: Record<string, string> = {
  restaurants: "All Katy restaurants",
  shopping: "All Katy stores",
  directory: "All local services",
};
export async function Footer({ s }: { s: Settings }) {
  const [counts, total] = await Promise.all([getCounts(), getTotal()]);
  const links = s.footer.links?.length ? s.footer.links : FOOTER,
    cats = counts.filter((c) => c.n && !c.slug.startsWith("other-")).sort((a, b) => b.n - a.n),
    social = Object.entries(s.social).filter(([, u]) => safeUrl(u));
  return (
    <footer className="mt-20 bg-navy text-[#E6E2DB]">
      <div className="overflow-hidden border-t border-border bg-[#FFF9EC] text-foreground">
        <div className="wrap grid items-center gap-6 pt-12 pb-6 md:grid-cols-2 md:gap-14">
          <div>
            <h2 className="text-3xl font-extrabold sm:text-4xl">What is on in Katy, by email</h2>
            <p className="mt-2 text-lg leading-7">Events, new restaurants and local guides. Written for Katy.</p>
          </div>
          <NewsletterForm />
        </div>
        <img
          src="/images/texas-footer.svg"
          alt="Texas ranch scene with longhorns, a windmill, a cowboy, rice dryers and a water tower with a star"
          width={1800}
          height={212}
          loading="lazy"
          className="block h-[8.5rem] w-full object-cover object-[28%_100%] sm:h-44 lg:h-52 2xl:h-auto"
        />
      </div>
      <div className="wrap grid gap-x-8 gap-y-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.7fr_1fr_1fr_1fr_1fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo name={s.site.name} url={s.site.logo_url} light />
          <p className="mt-4 max-w-xs text-sm leading-6">
            An independent guide and business directory for Greater Katy, Texas. Not affiliated with the City of Katy.
          </p>
          {s.site.contact_email && (
            <a
              href={`mailto:${s.site.contact_email}`}
              className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-white hover:underline"
            >
              <Icon name="Mail" className="size-5 text-[#FF8A85]" />
              {s.site.contact_email}
            </a>
          )}
          {social.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-3 text-sm">
              {social.map(([k, u]) => (
                <li key={k}>
                  <a
                    href={u}
                    rel="noopener me"
                    className="grid size-11 place-items-center rounded-full bg-white hover:bg-[#F5F1E9]"
                    aria-label={NAMES[k] ?? k.charAt(0).toUpperCase() + k.slice(1)}
                  >
                    {ICON[k] ? (
                      <img
                        src={`/social/${ICON[k]}`}
                        alt=""
                        width={22}
                        height={22}
                        className="size-[1.4rem] object-contain"
                      />
                    ) : (
                      <span className="px-1 text-xs font-bold text-navy">{host(u)}</span>
                    )}
                  </a>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5">
            <LangSwitch footer />
          </div>
        </div>
        {FOOT_COLUMNS.map((k) => (
          <nav key={k.title} aria-label={k.title}>
            <h2 className="font-bold text-white">{k.title}</h2>
            <ul className="mt-3 text-sm">
              {k.links.map((x) => (
                <li key={x.href}>
                  <LazyLink href={x.href} className="inline-block py-1.5 hover:text-white hover:underline">
                    {x.label}
                  </LazyLink>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      {cats.length > 0 && (
        <nav className="border-t border-[#3A3A40]" aria-label="Businesses by category">
          <div className="wrap py-10">
            <h2 className="text-lg font-bold text-white">Browse Katy businesses by category</h2>
            <div className="mt-6 grid gap-x-8 gap-y-8 lg:grid-cols-[1fr_1fr_2fr]">
              {(
                [
                  ["Restaurants", "restaurants", "/restaurants/", "sm:columns-3 lg:columns-1"],
                  ["Shopping", "shopping", "/shopping/", "sm:columns-3 lg:columns-1"],
                  ["Local services", "directory", "/directory/", "sm:columns-3 lg:columns-2"],
                ] as const
              ).map(([t, key, href, col]) => {
                const all = cats.filter((c) => c.section === key),
                  max = key === "directory" ? 13 : 6;
                return (
                  <div key={key}>
                    <h3 className="text-sm font-bold text-white">{t}</h3>
                    <ul className={`mt-2 columns-2 gap-x-6 text-[0.8125rem] ${col}`}>
                      {all.slice(0, max).map((c) => (
                        <li key={c.id} className="break-inside-avoid">
                          <LazyLink href={c.path} className="inline-block py-1 hover:text-white hover:underline">
                            {c.name.replace(" in Katy, Texas", "")}
                          </LazyLink>
                        </li>
                      ))}
                      <li>
                        <LazyLink href={href} className="inline-block py-1 font-semibold text-white hover:underline">
                          {ALL[key]}
                        </LazyLink>
                      </li>
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </nav>
      )}
      <div className="border-t border-[#3A3A40]">
        <div className="wrap pt-6 pb-24 text-xs leading-5 lg:pb-8">
          <nav aria-label="Site information">
            <ul className="flex flex-wrap gap-x-5">
              {links.map((x) => (
                <li key={x.href}>
                  <LazyLink href={x.href} className="inline-block py-2 hover:text-white hover:underline">
                    {x.label}
                  </LazyLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
            <p>
              © {new Date().getFullYear()} {s.site.name}. Map and basic listing data ©{" "}
              <a className="underline" href="https://www.openstreetmap.org/copyright">
                OpenStreetMap contributors
              </a>{" "}
              (ODbL) and{" "}
              <a className="underline" href="https://docs.overturemaps.org/attribution/">
                Overture Maps Foundation
              </a>
              . Boundaries and population: U.S. Census Bureau.
            </p>
            {total > 0 && (
              <p className="font-semibold text-white">
                <span>{total.toLocaleString("en-US")} businesses listed</span>
              </p>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
