import "server-only";
import { cache } from "react";
import { isEmpty } from "@/components/pages/lists";
import { LINK_DEFAULTS, makeLinker, ring, spread, type LinkRules, type Target } from "./autolink";
import {
  getArticles,
  getAttractions,
  getBodies,
  getCounts,
  getHoods,
  getPages,
  getSchools,
  getSettings,
  getZips,
} from "./data";
import type { Category, CatCount } from "./types";
export type L = { href: string; label: string };
export type Group = { title: string; links: L[] };
type Cat = Pick<Category, "name" | "section">;
/** "Dentists in Katy, Texas" or "Italian Restaurants in Katy, Texas". */
export const catName = (c: Cat) =>
  /Katy/.test(c.name)
    ? c.name
    : `${c.name}${c.section === "restaurants" && !/Restaurants|Shops|Bars|Bakeries|Desserts|Food|Late|Tea/.test(c.name) ? " Restaurants" : ""} in Katy, Texas`;
const short = (s: string) => s.replace(/ (in|near|for|of) Katy, Texas(?: In\?)?$| in Katy$|, Texas$/i, "");
/** Pages that people may find through Google and that have something on them. */
export const getLinkPages = cache(async () => {
  const p = (await getPages()).filter((x) => !x.noindex && x.path !== "/"),
    e = await Promise.all(p.map((x) => isEmpty(x.template, x.config)));
  return p.filter((_, i) => !e[i]);
});
export const getRules = cache(async (): Promise<LinkRules> => ({ ...LINK_DEFAULTS, ...(await getSettings()).links }));
/** Other words people use for a page. New pages are found by their heading without being listed here. */
const ALSO: Record<string, string[]> = {
  "/map/city-limits/": ["city limits", "inside the city"],
  "/map/counties/": ["which county", "county line", "county lines"],
  "/map/population/": ["population of Katy"],
  "/schools/calendar/": ["school calendar"],
  "/shopping/katy-mills/": ["Katy Mills"],
  "/shopping/buc-ees/": ["Buc-ee's"],
  "/things-to-do/typhoon-texas/": ["Typhoon Texas"],
  "/things-to-do/merrell-center/": ["Merrell Center"],
  "/things-to-do/legacy-stadium/": ["Legacy Stadium", "Rhodes Stadium"],
  "/things-to-do/katy-football/": ["Katy ISD football", "high school football"],
  "/things-to-do/movie-theaters/": ["movie theaters", "movie theater"],
  "/events/katy-rodeo/": ["Katy rodeo", "Livestock Show"],
  "/living/driver-license/": ["driver license office", "driver license"],
  "/living/car-registration/": ["car registration", "vehicle registration"],
  "/living/vehicle-inspection/": ["emissions test", "vehicle inspection"],
  "/living/animal-shelter/": ["animal shelter", "animal control"],
  "/living/police-and-fire/": ["non-emergency number"],
  "/living/courts/": ["municipal court"],
  "/living/is-katy-sinking/": ["subsidence", "sinking"],
  "/utilities/power-outage/": ["power outage", "power outages"],
  "/utilities/internet/": ["internet providers", "fiber internet"],
  "/schools/summer-camps/": ["summer camps", "summer camp"],
  "/travel/pet-friendly-hotels/": ["pet-friendly hotels"],
  "/travel/extended-stay-hotels/": ["extended stay"],
  "/travel/katy-to-galveston/": ["Galveston"],
  "/things-to-do/pumpkin-patches/": ["pumpkin patch", "pumpkin patches"],
  "/weather/": ["Katy weather", "weather forecast"],
  "/weather/radar/": ["rain radar", "weather radar"],
  "/things-to-do/boardwalk/": ["Boardwalk District", "the boardwalk"],
  "/things-to-do/kids/": ["things to do with kids"],
  "/things-to-do/free/": ["free things to do"],
  "/things-to-do/": ["things to do in Katy"],
  "/utilities/trash-pickup/": ["trash pickup", "recycling pickup", "trash and recycling"],
  "/utilities/water/": ["water bill", "water bills", "water service"],
  "/travel/gas-prices/": ["gas prices", "fuel cost"],
  "/travel/katy-to-houston/": ["Katy to Houston", "downtown Houston"],
  "/travel/katy-to-austin/": ["Katy to Austin"],
  "/travel/katy-to-dallas/": ["Katy to Dallas"],
  "/travel/katy-to-san-antonio/": ["Katy to San Antonio"],
  "/living/katy-2040-plan/": ["2040 plan", "comprehensive plan"],
  "/jobs/city-of-katy/": ["City of Katy jobs", "city jobs"],
  "/schools/": ["Katy ISD schools", "schools in Katy"],
  "/neighborhoods/": ["Katy neighborhoods", "master-planned communities"],
  "/zip-codes/": ["Katy ZIP codes", "ZIP codes"],
  "/restaurants/": ["Katy restaurants", "local restaurants"],
};
/** Too vague to link: they turn up in sentences about something else. */
const VAGUE = new Set(
  "storage printing shopping electronics furniture clothing more restaurants more stores open late contact us add your business claim your business site map parks jobs".split(
    " ",
  ),
);
const many = (s: string) => s.trim().includes(" ");
/** Every page that may be linked from a text, most important first. Content added later joins by itself. */
const getTargets = cache(async (): Promise<Target[]> => {
  const [rules, pages, counts, hoods, zips, att, sch, arts] = await Promise.all([
    getRules(),
    getLinkPages(),
    getCounts(),
    getHoods(),
    getZips(),
    getAttractions(),
    getSchools(),
    getArticles(),
  ]);
  return [
    ...rules.rules.map((r) => ({ path: r.path, phrases: [r.phrase] })),
    ...pages
      .filter((p) => !["legal", "contact", "sitemap", "claim", "add-business", "submit-event"].includes(p.template))
      .map((p) => ({ path: p.path, phrases: [...(ALSO[p.path] ?? []), p.h1, short(p.h1)].filter(many) })),
    ...zips.map((z) => ({ path: `/zip-codes/${z.slug}/`, phrases: [z.slug, `ZIP code ${z.slug}`] })),
    ...hoods.map((h) => ({
      path: `/neighborhoods/${h.slug}/`,
      phrases: [h.name].filter((n) => n.length > 5),
      name: true,
    })),
    ...sch.map((s) => ({ path: `/schools/${s.slug}/`, phrases: [s.name].filter(many), name: true })),
    ...att.map((a) => ({ path: `/attractions/${a.slug}/`, phrases: [a.name].filter(many), name: true })),
    ...counts
      .filter((c) => c.n > 0 && !c.slug.startsWith("other-"))
      .map((c) => {
        const n = short(catName(c));
        return { path: c.path, phrases: [catName(c), n].filter((x) => x.length > 4 && !VAGUE.has(x.toLowerCase())) };
      }),
    ...arts.map((a) => ({ path: `/guides/${a.slug}/`, phrases: [a.title] })),
  ];
});
/** Links names of our pages inside the texts of one page. */
export const linkerFor = cache(async (path: string) => {
  const r = await getRules();
  return r.on ? (await getLinker())(path, r.max) : null;
});
const getLinker = cache(async () => makeLinker(await getTargets(), (await getRules()).off));
/** Categories that belong together. A category that is not listed gets others from its own section. */
const KIN = [
  "dentists pediatric-dentists orthodontists doctors pediatricians dermatologists urgent-care hospitals imaging-labs pharmacies opticians",
  "chiropractors physical-therapy foot-doctors doctors counseling senior-living",
  "auto-repair oil-change auto-glass-tint tire-shops rv-dealers car-washes car-dealers car-rentals gas-stations auto-parts",
  "plumbers electricians hvac roofers garage-doors locksmiths pest-control appliance-repair handyman landscaping tree-service pool-services cleaning movers storage home-improvement furniture",
  "hair-salons barbers hair-braiding nail-salons brows-lashes-waxing skin-care-med-spas spas tanning-salons tattoos beauty-supply gyms",
  "martial-arts swim-gymnastics gyms lessons preschools driving-schools",
  "banks insurance financial-services lawyers real-estate-agents apartments",
  "churches mosques temples",
  "veterinarians pet-boarding pet-groomers pet-stores",
  "printing post-offices",
  "electronics phone-repair department-stores furniture",
  "photographers florists jewelry lessons books-gifts",
  "american burgers sandwiches steakhouses bbq breakfast chicken-wings",
  "mexican latin seafood buffets",
  "chinese korean sushi thai vietnamese bubble-tea",
  "halal indian mediterranean",
  "italian pizza",
  "coffee-shops bakeries desserts bubble-tea breakfast",
  "bars open-late fast-food chicken-wings",
  "thrift-stores malls department-stores clothing jewelry sporting-goods",
  "grocery-stores convenience-stores liquor-stores gas-stations",
].map((x) => x.split(" "));
export function relatedCats(counts: CatCount[], c: { slug: string; path: string; section: string }, n: number) {
  const live = counts.filter((x) => x.n > 0 && x.path !== c.path),
    kin = KIN.filter((k) => k.includes(c.slug)).flatMap((k) => ring(k, (x) => x === c.slug, k.length)),
    near = kin.map((s) => live.find((x) => x.slug === s)).filter((x): x is CatCount => Boolean(x)),
    all = counts.filter((x) => x.n > 0 && x.section === c.section).sort((a, b) => a.path.localeCompare(b.path));
  return [...new Set([...near, ...ring(all, (x) => x.path === c.path, all.length)])]
    .filter((x) => x.path !== c.path)
    .slice(0, n);
}
/** Folders with pages that help a reader of this kind of page. */
const TOPICS: Record<string, string[]> = {
  restaurants: ["/restaurants/", "/things-to-do/", "/events/"],
  shopping: ["/shopping/", "/things-to-do/", "/events/"],
  directory: ["/living/", "/utilities/", "/guides/", "/map/", "/neighborhoods/"],
  travel: ["/travel/", "/things-to-do/", "/weather/", "/events/"],
  faith: ["/prayer-times/", "/libraries/", "/living/", "/events/"],
  schools: ["/schools/", "/libraries/", "/living/", "/things-to-do/kids/", "/things-to-do/playgrounds/"],
  attractions: ["/things-to-do/", "/events/", "/weather/"],
  area: ["/map/", "/living/", "/utilities/", "/schools/", "/guides/", "/zip-codes/", "/jobs/", "/libraries/", "/time/"],
  guides: ["/map/", "/living/", "/utilities/", "/schools/", "/neighborhoods/", "/zip-codes/", "/time/", "/weather/"],
};
/** The folders used for a page of the site, by the first part of its address. */
const FROM: Record<string, string> = {
  map: "area",
  living: "area",
  utilities: "area",
  "zip-codes": "area",
  libraries: "schools",
  jobs: "area",
  time: "travel",
  weather: "attractions",
  "prayer-times": "faith",
  events: "attractions",
  "things-to-do": "attractions",
};
async function topic(kind: string, self: string, n: number): Promise<L[]> {
  const [pages, arts] = await Promise.all([getLinkPages(), getArticles()]),
    all = [
      ...pages.map((p) => ({ href: p.path, label: p.h1 })),
      ...arts.map((a) => ({ href: `/guides/${a.slug}/`, label: a.title })),
    ].filter((x) => TOPICS[kind]?.some((t) => x.href.startsWith(t)));
  return spread(
    all.filter((x) => x.href !== self),
    self,
    n,
  );
}
/** For each address, the guides and pages whose text links to it. Worked out once and kept until a text or a rule changes. */
let known: { sign: string; map: Map<string, L[]> } | null = null;
const getMentions = cache(async () => {
  const [bodies, targets, rules] = await Promise.all([getBodies(), getTargets(), getRules()]),
    sign = `${JSON.stringify(rules)}|${targets.length}|${bodies.length}|${bodies.reduce((s, b) => s + b.html.length, 0)}`;
  if (known?.sign === sign) return known.map;
  const link = await getLinker(),
    map = new Map<string, L[]>();
  for (const b of bodies)
    for (const [, href] of new Set(
      [
        ...link(b.path, 99)
          .html(b.html)
          .matchAll(/href="(\/[^"#?]*)/g),
      ].map((m) => m[1]),
    ).entries())
      if (href !== b.path) map.set(href, [...(map.get(href) ?? []), { href: b.path, label: b.title }]);
  known = { sign, map };
  return map;
});
/** Guides and pages whose text talks about this page, so a link goes both ways. */
async function mentions(self: string, n: number): Promise<L[]> {
  if (!(await getRules()).on) return [];
  return (await getMentions()).get(self)?.slice(0, n) ?? [];
}
type Ctx = {
  path: string;
  zip?: string | null;
  hood?: { name: string; slug: string } | null;
  cat?: { slug: string; path: string; section: string; name: string } | null;
  /** Schools and attractions name their own topic. */
  kind?: "schools" | "attractions" | "area" | "guides";
  /** Already linked on the page, so not needed twice. */
  skip?: string[];
};
/** The related links under a page. All of it comes from live data, so it stays right when content changes. */
export async function relatedLinks(x: Ctx): Promise<Group[]> {
  const [counts, zips, hoods] = await Promise.all([getCounts(), getZips(), getHoods()]),
    out: Group[] = [],
    used = new Set([x.path, ...(x.skip ?? [])]),
    add = (title: string, l: L[]) => {
      const links = l.filter((k) => !used.has(k.href) && used.add(k.href));
      if (links.length) out.push({ title, links });
    },
    top = x.path.split("/")[1],
    kind =
      x.kind ??
      (x.cat
        ? /mosques|churches|temples/.test(x.cat.slug)
          ? "faith"
          : x.cat.path.startsWith("/travel/")
            ? "travel"
            : x.cat.section
        : (FROM[top] ?? top)),
    zip = zips.find((z) => z.slug === x.zip);
  if (x.zip || x.hood) {
    const inZip = hoods.filter((h) => h.zip_code === x.zip);
    add("This part of Katy", [
      ...(x.hood ? [{ href: `/neighborhoods/${x.hood.slug}/`, label: `${x.hood.name} neighborhood guide` }] : []),
      ...(zip ? [{ href: `/zip-codes/${zip.slug}/`, label: `ZIP code ${zip.slug}: map, schools and businesses` }] : []),
      ...spread(inZip, x.path, 2).map((h) => ({
        href: `/neighborhoods/${h.slug}/`,
        label: `${h.name} neighborhood guide`,
      })),
    ]);
  } else if (x.cat)
    add("Search by area", [
      ...zips.map((z) => ({ href: `/zip-codes/${z.slug}/`, label: `ZIP code ${z.slug}: map, schools and businesses` })),
    ]);
  if (x.cat)
    add(
      "Similar places",
      relatedCats(counts, x.cat, 5).map((c) => ({ href: c.path, label: catName(c) })),
    );
  add("Katy guides", [...(await mentions(x.path, 3)), ...(await topic(kind, x.path, 4))].slice(0, 5));
  return out;
}
