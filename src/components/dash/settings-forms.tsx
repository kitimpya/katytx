"use client";
import { useState } from "react";
import { findBusinesses, saveSetting } from "@/app/actions/admin";
import { FOOTER, NAV } from "@/lib/nav";
import { PRICES, type Prices } from "@/lib/pricing";
import type { Settings } from "@/lib/types";
import { Act } from "./action";
import { ImageInput } from "./image-input";
import { Card } from "./kit";
import { TileEditor } from "./tile-editor";
const T = ({ l, v, s, area, h }: { l: string; v: string; s: (x: string) => void; area?: boolean; h?: string }) => (
  <label className="block text-sm font-semibold text-navy">
    {l}
    {area ? (
      <textarea className="field mt-1" rows={3} value={v} onChange={(e) => s(e.target.value)} />
    ) : (
      <input className="field mt-1" value={v} onChange={(e) => s(e.target.value)} />
    )}
    {h && <span className="mt-1 block font-normal text-muted-foreground">{h}</span>}
  </label>
);
type Link = { label: string; href: string; children?: Link[] };
const toText = (l: Link[]) =>
  l
    .map((x) => [`${x.label} | ${x.href}`, ...(x.children ?? []).map((c) => `  ${c.label} | ${c.href}`)].join("\n"))
    .join("\n");
export function parseLinks(t: string): Link[] | string {
  const out: Link[] = [];
  for (const [i, line] of t.split("\n").entries()) {
    if (!line.trim()) continue;
    const [label, href] = line.split("|").map((x) => x.trim());
    if (!label || !/^(\/|https?:\/\/)/.test(href ?? ""))
      return `Line ${i + 1} needs a name, a bar and an address, like: Parks | /things-to-do/parks/`;
    if (/^\s/.test(line) && out.length) (out.at(-1)!.children ??= []).push({ label, href });
    else out.push({ label, href });
  }
  return out;
}
export function SettingsForms({
  s,
  featured,
  articles,
}: {
  s: Settings;
  featured: { id: string; name: string }[];
  articles: { id: string; title: string }[];
}) {
  const [site, setSite] = useState(s.site),
    [home, setHome] = useState(s.home),
    [soc, setSoc] = useState(s.social),
    [rules, setRules] = useState(s.rules),
    [nav, setNav] = useState(toText(s.nav.items ?? NAV)),
    [foot, setFoot] = useState(toText(s.footer.links ?? FOOTER)),
    [price, setPrice] = useState({ ...PRICES, ...s.pricing }),
    [feat, setFeat] = useState(featured),
    [q, setQ] = useState(""),
    [hits, setHits] = useState<{ id: string; name: string; sub: string | null }[]>([]);
  const links = (key: "nav" | "footer", t: string) => async () => {
    const l = parseLinks(t);
    return typeof l === "string"
      ? { ok: false, message: l }
      : saveSetting(key, key === "nav" ? { items: l.length ? l : null } : { links: l.length ? l : null });
  };
  return (
    <div className="max-w-4xl space-y-5">
      <Card title="Website">
        <div className="grid gap-4 sm:grid-cols-2">
          <T l="Website name" v={site.name} s={(x) => setSite({ ...site, name: x })} />
          <T l="Tagline" v={site.tagline} s={(x) => setSite({ ...site, tagline: x })} />
          <T l="Contact email" v={site.contact_email} s={(x) => setSite({ ...site, contact_email: x })} />
          <T l="Contact phone" v={site.phone} s={(x) => setSite({ ...site, phone: x })} />
          <div>
            <p className="text-sm font-semibold text-navy">Logo</p>
            <ImageInput
              label="logo"
              value={site.logo_url || null}
              onChange={(u) => setSite({ ...site, logo_url: u ?? "" })}
            />
          </div>
          <div>
            <p className="text-sm font-semibold text-navy">Favicon</p>
            <ImageInput
              label="favicon"
              value={site.favicon_url || null}
              onChange={(u) => setSite({ ...site, favicon_url: u ?? "" })}
            />
          </div>
        </div>
        <div className="mt-4">
          <Act primary run={() => saveSetting("site", site)}>
            Save website details
          </Act>
        </div>
      </Card>
      <Card title="Homepage">
        <div className="space-y-4">
          <T l="Heading" v={home.hero_title} s={(x) => setHome({ ...home, hero_title: x })} />
          <T area l="Description" v={home.hero_text} s={(x) => setHome({ ...home, hero_text: x })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm font-semibold text-navy">Main photo</p>
              <ImageInput
                label="main photo"
                value={home.hero_image || null}
                onChange={(u) => setHome({ ...home, hero_image: u ?? "" })}
              />
              <p className="mt-1 text-sm text-muted-foreground">
                Empty uses the built-in LaCenterra photo (public domain).
              </p>
            </div>
            <T l="Photo credit" v={home.hero_credit} s={(x) => setHome({ ...home, hero_credit: x })} />
          </div>
          <TileEditor value={home.tiles} onChange={(tiles) => setHome({ ...home, tiles })} />
          <div>
            <p className="text-sm font-semibold text-navy">Featured businesses</p>
            <ul className="my-2 flex flex-wrap gap-2">
              {feat.map((b) => (
                <li key={b.id}>
                  <button
                    type="button"
                    className="chip"
                    aria-label={`Remove ${b.name}`}
                    onClick={() => setFeat(feat.filter((x) => x.id !== b.id))}
                  >
                    {b.name} ×
                  </button>
                </li>
              ))}
              {!feat.length && (
                <li className="text-sm text-muted-foreground">
                  None chosen. The homepage shows complete listings from different categories instead.
                </li>
              )}
            </ul>
            <div className="flex gap-2">
              <input
                className="field"
                aria-label="Find a business"
                placeholder="Find a business to feature"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <button type="button" className="btn btn-outline" onClick={async () => setHits(await findBusinesses(q))}>
                Find
              </button>
            </div>
            {hits.length > 0 && (
              <ul className="mt-2 divide-y divide-border rounded-lg border border-border">
                {hits.map((h) => (
                  <li key={h.id}>
                    <button
                      type="button"
                      className="w-full px-3 py-2 text-left text-sm hover:bg-muted"
                      onClick={() => {
                        if (!feat.some((x) => x.id === h.id)) setFeat([...feat, h]);
                        setHits([]);
                        setQ("");
                      }}
                    >
                      <strong>{h.name}</strong>, {h.sub}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <fieldset>
            <legend className="text-sm font-semibold text-navy">Featured guides</legend>
            <p className="text-sm text-muted-foreground">Choose none to show the newest.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {articles.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className="chip"
                  aria-pressed={home.featured_articles.includes(a.id)}
                  onClick={() =>
                    setHome({
                      ...home,
                      featured_articles: home.featured_articles.includes(a.id)
                        ? home.featured_articles.filter((x) => x !== a.id)
                        : [...home.featured_articles, a.id],
                    })
                  }
                >
                  {a.title}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="mt-4">
          <Act primary run={() => saveSetting("home", { ...home, featured_businesses: feat.map((b) => b.id) })}>
            Save homepage
          </Act>
        </div>
      </Card>
      <Card title="Prices">
        <p className="mb-3 text-sm">US dollars, shown on the Advertise With Us page.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ["featured_month", "Featured, a month"],
              ["featured_year", "Featured, a year"],
              ["spotlight_month", "Spotlight, a month"],
              ["spotlight_year", "Spotlight, a year"],
            ] as [keyof Prices, string][]
          ).map(([k, l]) => (
            <label key={k} className="text-sm font-semibold text-navy">
              {l}
              <input
                type="number"
                min={0}
                step="any"
                className="field mt-1"
                value={Number.isNaN(price[k]) ? "" : price[k]}
                onChange={(e) => setPrice({ ...price, [k]: e.target.valueAsNumber })}
              />
            </label>
          ))}
        </div>
        <div className="mt-4">
          <Act primary run={() => saveSetting("pricing", price)}>
            Save prices
          </Act>
        </div>
      </Card>
      <Card title="Social links">
        <div className="grid gap-4 sm:grid-cols-2">
          {["facebook", "instagram", "x", "youtube"].map((k) => (
            <T
              key={k}
              l={k === "x" ? "X" : k[0].toUpperCase() + k.slice(1)}
              v={soc[k] ?? ""}
              s={(x) => setSoc({ ...soc, [k]: x })}
            />
          ))}
        </div>
        <div className="mt-4">
          <Act primary run={() => saveSetting("social", soc)}>
            Save social links
          </Act>
        </div>
      </Card>
      <Card title="Menus">
        <p className="mb-3 text-sm">
          One link per line: name, a bar, then the address. Start a line with two spaces to put it in the dropdown above
          it.
        </p>
        <div className="grid gap-4 lg:grid-cols-2">
          <label className="text-sm font-semibold text-navy">
            Main menu
            <textarea
              className="field mt-1 font-mono !text-sm"
              rows={16}
              value={nav}
              onChange={(e) => setNav(e.target.value)}
            />
          </label>
          <label className="text-sm font-semibold text-navy">
            Footer links
            <textarea
              className="field mt-1 font-mono !text-sm"
              rows={16}
              value={foot}
              onChange={(e) => setFoot(e.target.value)}
            />
          </label>
        </div>
        <div className="mt-4 flex gap-2">
          <Act primary run={links("nav", nav)}>
            Save main menu
          </Act>
          <Act primary run={links("footer", foot)}>
            Save footer
          </Act>
        </div>
      </Card>
      <Card title="Registration, reviews and submissions">
        <div className="space-y-1">
          {(
            [
              ["review_approval", "New reviews wait for my approval"],
              ["registration_open", "Visitors can create accounts"],
              ["business_submissions_open", "Visitors can suggest businesses"],
              ["event_submissions_open", "Visitors can submit events"],
            ] as const
          ).map(([k, l]) => (
            <label key={k} className="flex min-h-11 items-center gap-2.5 text-sm font-medium">
              <input
                type="checkbox"
                className="size-5 accent-[#CF1820]"
                checked={rules[k] ?? true}
                onChange={(e) => setRules({ ...rules, [k]: e.target.checked })}
              />
              {l}
            </label>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Without approval, reviews go live at once, except those with a link. Listings, events, jobs and offers always
          wait for you.
        </p>
        <div className="mt-4">
          <Act primary run={() => saveSetting("rules", rules)}>
            Save rules
          </Act>
        </div>
      </Card>
    </div>
  );
}
