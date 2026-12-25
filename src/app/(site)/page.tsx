import type { Metadata } from "next";
import Link from "next/link";
import { ArticleCard, AttractionCard, FeaturedCard, HoodCard, ListingCard } from "@/components/site/cards";
import { Section, TileLink } from "@/components/site/bits";
import { HeroPhoto } from "@/components/site/hero-photo";
import { Icon } from "@/components/site/icon";
import { LinkedFaqs, LinkedHtml } from "@/components/site/related";
import { SearchBox } from "@/components/site/search-box";
import { AddressTool } from "@/components/tools/address-tool";
import { EventsBrowser } from "@/components/tools/events-calendar";
import { ExploreMap } from "@/components/tools/explore-map";
import { newOpenings } from "@/components/pages/lists";
import {
  getArticles,
  getAttractions,
  getCounts,
  getEvents,
  getFeatured,
  getHoods,
  getListings,
  getPage,
  getSettings,
  upcoming,
} from "@/lib/data";
import { SITE } from "@/lib/env";
import { TILES } from "@/lib/nav";
import { katyToday, safeUrl } from "@/lib/format";
import { JsonLd, meta } from "@/lib/seo";
export const revalidate = 3600;
export async function generateMetadata(): Promise<Metadata> {
  const p = await getPage("/");
  return meta({
    title: p?.seo_title ?? "Katy, Texas – Local Guide, Things to Do & ZIP Codes",
    description: p?.meta_description,
    path: "/",
  });
}
export default async function Home() {
  const [page, s, att, hoods, ev, counts, feat, art, fresh] = await Promise.all([
      getPage("/"),
      getSettings(),
      getAttractions(),
      getHoods(),
      getEvents(),
      getCounts(),
      getFeatured(),
      getArticles(),
      newOpenings(),
    ]),
    rest = (
      await Promise.all(
        ["mexican", "seafood", "vietnamese", "steakhouses", "korean", "coffee-shops"].map((c) =>
          getListings({ cat: c, sect: "restaurants", lim: 1 }),
        ),
      )
    ).flatMap((r) => r.rows);
  const cuisines = counts
      .filter((c) => c.section === "restaurants" && c.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, 10),
    arts = s.home.featured_articles?.length
      ? art.filter((a) => s.home.featured_articles.includes(a.id))
      : art.slice(0, 3);
  return (
    <>
      <JsonLd
        data={[
          {
            "@type": "WebSite",
            "@id": `${SITE}/#website`,
            name: s.site.name,
            url: SITE + "/",
            inLanguage: "en-US",
            publisher: { "@id": `${SITE}/#organization` },
            potentialAction: {
              "@type": "SearchAction",
              target: { "@type": "EntryPoint", urlTemplate: `${SITE}/search/?q={search_term_string}` },
              "query-input": "required name=search_term_string",
            },
          },
          {
            "@type": "Organization",
            "@id": `${SITE}/#organization`,
            name: s.site.name,
            url: SITE + "/",
            logo: `${SITE}/brand/explore-katy-app-icon.png`,
            areaServed: "Greater Katy, Texas",
            ...(s.site.contact_email ? { email: s.site.contact_email } : {}),
            sameAs: Object.values(s.social).filter((u) => safeUrl(u)),
          },
        ]}
      />
      <section className="relative isolate bg-navy">
        <HeroPhoto
          src={s.home.hero_image}
          alt="Clock tower at LaCenterra in Cinco Ranch, Katy, Texas"
          className="!left-auto -z-10 object-cover object-[30%_12%] opacity-35 md:!w-[62%] md:opacity-100"
        />
        <div className="absolute inset-0 -z-10 hidden bg-[linear-gradient(90deg,#17171A_38%,rgba(23,23,26,.55)_58%,rgba(23,23,26,.12)_100%)] md:block" />
        <div className="wrap py-16 sm:py-24">
          <h1 className="max-w-2xl text-4xl font-extrabold !text-white sm:text-6xl sm:leading-[1.05]">
            {s.home.hero_title}
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-7 text-white">{s.home.hero_text}</p>
          <div className="mt-7 max-w-2xl">
            <SearchBox />
          </div>
          <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-white">
            Popular:{" "}
            {[
              ["Typhoon Texas", "/things-to-do/typhoon-texas/"],
              ["Katy weather", "/weather/"],
              ["Katy to Houston", "/travel/katy-to-houston/"],
              ["City of Katy jobs", "/jobs/city-of-katy/"],
            ].map(([l, u]) => (
              <Link key={u} href={u} className="py-0.5 font-semibold underline underline-offset-4">
                {l}
              </Link>
            ))}
          </p>
        </div>
        {s.home.hero_credit && <p className="absolute right-3 bottom-2 text-xs text-white">{s.home.hero_credit}</p>}
      </section>
      <div className="wrap">
        <section className="relative z-10 -mt-6" aria-label="Popular categories" hidden={s.home.tiles?.length === 0}>
          <ul className="panel grid grid-cols-3 divide-border overflow-hidden sm:grid-cols-4 lg:grid-cols-6">
            {(s.home.tiles ?? TILES).map(({ href: u, icon: i, label: l }) => (
              <li key={u + l}>
                <Link
                  href={u}
                  className="flex flex-col items-center gap-2 px-2 py-5 text-center text-sm font-semibold text-navy transition-colors hover:bg-accent"
                >
                  <Icon name={i} className="size-7 text-teal-dark" />
                  {l}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        {feat.length > 0 && (
          <Section title="Featured businesses" href="/directory/" more="Business directory">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {feat.map((b) => (
                <FeaturedCard key={b.id} b={b} />
              ))}
            </div>
          </Section>
        )}
        <Section title="Find a Katy ZIP code" href="/zip-codes/" more="ZIP code map">
          <div className="panel p-5 sm:p-6">
            <AddressTool
              mode="zip"
              map={false}
              hoods={hoods.map((h) => ({ name: h.name, slug: h.slug, zip_code: h.zip_code }))}
            />
            <ul className="mt-5 flex flex-wrap gap-2">
              {["77449", "77450", "77493", "77494"].map((z) => (
                <li key={z}>
                  <Link href={`/zip-codes/${z}/`} className="chip">
                    {z}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Section>
        <Section title="Explore the Katy map" href="/map/" more="Open full map">
          <ExploreMap className="h-[460px]" layers={false} />
        </Section>
        <Section title="Popular things to do" href="/things-to-do/" more="All things to do in Katy">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {att
              .filter((a) => a.featured)
              .slice(0, 6)
              .map((a) => (
                <AttractionCard key={a.id} a={a} />
              ))}
          </div>
        </Section>
        <Section title="Upcoming events" href="/events/" more="Full calendar">
          <EventsBrowser compact events={ev.filter((e) => upcoming(e).length)} today={katyToday()} />
        </Section>
        <Section title="Popular neighborhoods" href="/neighborhoods/" more="All Katy neighborhoods">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {hoods
              .filter((h) => h.featured)
              .slice(0, 6)
              .map((h) => (
                <HoodCard key={h.id} h={h} />
              ))}
          </div>
        </Section>
        <Section title="Restaurants" href="/restaurants/" more="All cuisines">
          <ul className="mb-5 flex flex-wrap gap-2">
            {cuisines.map((c) => (
              <li key={c.path}>
                <Link href={c.path} className="chip">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rest.map((b) => (
              <ListingCard key={b.id} b={b} />
            ))}
          </div>
        </Section>
        {fresh.total > 0 && (
          <Section title="New and coming soon" href="/new-businesses/" more="All new businesses">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {fresh.rows.slice(0, 6).map((b) => (
                <ListingCard key={b.id} b={b} />
              ))}
            </div>
          </Section>
        )}
        {page?.body_html && (
          <Section title="About Katy, Texas" href="/living/questions/" more="More questions about Katy">
            <LinkedHtml path="/" html={page.body_html} />
            <LinkedFaqs path="/" items={page.faqs} />
          </Section>
        )}
        <Section title="Local resources">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["/weather/", "CloudSun", "Weather", "Today and 7 days"],
              ["/map/counties/", "Map", "County finder", "Harris, Fort Bend or Waller"],
              ["/utilities/", "Droplets", "Utilities", "Water, trash and power"],
              ["/schools/calendar/", "CalendarDays", "School calendar", "Katy ISD 2026–2027"],
              ["/libraries/", "Library", "Libraries", "Branches and cards"],
              ["/travel/", "Car", "Distance calculator", "Miles, time and route"],
              ["/travel/gas-prices/", "Fuel", "Fuel cost", "Price your trip"],
              ["/time/", "Clock", "Local time", "Central Time"],
            ].map(([u, i, t, d]) => (
              <TileLink key={u} href={u} icon={<Icon name={i} />} title={t} sub={d} />
            ))}
          </div>
        </Section>
        {arts.length > 0 && (
          <Section title="Latest local guides" href="/guides/" more="All Katy guides">
            <div className="grid gap-4 md:grid-cols-3">
              {arts.map((a) => (
                <ArticleCard key={a.id} a={a} />
              ))}
            </div>
          </Section>
        )}
      </div>
    </>
  );
}
