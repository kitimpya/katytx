import Link from "next/link";
import { FOOTER, NAV } from "@/lib/nav";
import { host, safeUrl } from "@/lib/format";
import type { Settings } from "@/lib/types";
import { LangSwitch } from "./language";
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
export function Footer({ s }: { s: Settings }) {
  const links = s.footer.links?.length ? s.footer.links : FOOTER,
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
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo name={s.site.name} url={s.site.logo_url} light />
          <p className="mt-4 max-w-xs text-sm leading-6">
            An independent guide and business directory for Greater Katy, Texas. Not affiliated with the City of Katy.
          </p>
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
          <div className="mt-6">
            <LangSwitch footer />
          </div>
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
      <div className="border-t border-[#3A3A40]">
        <p className="wrap pt-5 pb-24 text-xs leading-5 lg:pb-5">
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
