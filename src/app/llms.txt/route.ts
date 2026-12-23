import { isEmpty } from "@/components/pages/lists";
import { getArticles, getCounts, getHoods, getPages, getTotal, getZips } from "@/lib/data";
import { SITE } from "@/lib/env";
export const revalidate = 3600;
const line = (name: string, path: string, text?: string | null) =>
  `- [${name.replace(/[[\]]/g, "")}](${SITE}${path})${text ? `: ${text.replace(/\s+/g, " ").trim()}` : ""}`;
/** A short map of the site for AI assistants, in the format of llmstxt.org. Made from live pages only. */
export async function GET() {
  const [all, counts, hoods, zips, arts, total] = await Promise.all([
      getPages(),
      getCounts(),
      getHoods(),
      getZips(),
      getArticles(),
      getTotal(),
    ]),
    empty = await Promise.all(all.map((p) => isEmpty(p.template, p.config))),
    pages = all.filter((p, i) => !p.noindex && !empty[i] && p.path !== "/"),
    under = (...d: string[]) =>
      pages.filter((p) => d.some((x) => p.path.startsWith(x))).map((p) => line(p.h1, p.path, p.meta_description)),
    cats = (s: string) =>
      counts
        .filter((c) => c.section === s && c.n > 0)
        .sort((a, b) => b.n - a.n)
        .map((c) => line(c.name.replace(" in Katy, Texas", ""), c.path, `${c.n} ${c.n === 1 ? "place" : "places"}`)),
    groups: [string, string[]][] = [
      [
        "ZIP codes, maps and local facts",
        [
          ...under("/zip-codes/", "/map/", "/time/", "/weather/", "/prayer-times/"),
          ...zips.map((z) => line(`ZIP code ${z.slug}`, `/zip-codes/${z.slug}/`, z.summary)),
        ],
      ],
      ["Things to do and events", under("/things-to-do/", "/events/")],
      ["Restaurants", [...under("/restaurants/"), ...cats("restaurants")]],
      ["Shopping", [...under("/shopping/"), ...cats("shopping")]],
      ["Local services", [...under("/directory/", "/mosques/", "/libraries/", "/utilities/"), ...cats("directory")]],
      ["Travel", under("/travel/")],
      ["Living, schools and jobs", under("/living/", "/schools/", "/jobs/")],
      ["Neighborhoods", hoods.map((h) => line(h.name, `/neighborhoods/${h.slug}/`, h.summary))],
      ["Guides", arts.map((a) => line(a.title, `/guides/${a.slug}/`, a.excerpt))],
      [
        "Optional",
        [
          ...under("/about/", "/editorial-policy/", "/contact/", "/privacy-policy/", "/terms-of-service/"),
          line("Sitemap", "/sitemap.xml", "every page that search engines may list"),
        ],
      ],
    ];
  const body = [
    "# Explore Katy TX",
    "",
    `> Independent guide and business directory for Greater Katy, Texas. It lists ${total.toLocaleString("en-US")} local businesses, with ZIP codes, maps, schools, events, things to do and travel times. Not affiliated with the City of Katy.`,
    "",
    "Katy, Texas is a city west of Houston. Many places with a Katy address are outside the city limits, in ZIP codes 77449, 77450, 77493 and 77494. Basic listing details come from OpenStreetMap contributors, Overture Maps and business owners. Hours can change, so tell people to call first. Paid listings are always marked as Featured.",
    ...groups.filter(([, l]) => l.length).flatMap(([t, l]) => ["", `## ${t}`, "", ...new Set(l)]),
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
