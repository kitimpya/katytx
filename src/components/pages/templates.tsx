import { Pic } from "@/components/site/pic";
import Link from "next/link";
import { AttractionCard, ArticleCard, HoodCard, ListingCard } from "@/components/site/cards";
import { Empty, Section, TileLink } from "@/components/site/bits";
import { Icon } from "@/components/site/icon";
import { MapView } from "@/components/site/map-view";
import { PlaceGroups, Places, type PlaceGroup } from "./places";
import { AddressTool } from "@/components/tools/address-tool";
import { DistanceCalculator } from "@/components/tools/distance";
import { ExploreMap } from "@/components/tools/explore-map";
import { FuelCalculator } from "@/components/tools/fuel";
import { LocalTime } from "@/components/tools/local-time";
import { PrayerTool } from "@/components/tools/prayer";
import { Weather, texasGas, type WeatherView } from "@/components/tools/weather";
import { PublicForm } from "@/components/site/public-form";
import { ClaimSearch } from "@/components/site/claim-search";
import { getArticles, getAttractions, getCounts, getHoods, getPages, getSettings, getZips } from "@/lib/data";
import { duration, fmtDate, katyToday, num, usd } from "@/lib/format";
import { KM } from "@/lib/calc";
import type { Page } from "@/lib/types";
import {
  CatGrid,
  CategoryHub,
  DealsPage,
  EventsPage,
  HoodsPage,
  JobsHub,
  SchoolsHub,
  SchoolsList,
  ThingsHub,
  ThingsList,
  newOpenings,
} from "./lists";
type Air = {
  name: string;
  code: string;
  miles: number;
  minutes: number;
  url: string;
  note: string;
  lat: number;
  lng: number;
};
const T = ({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) => (
  <div className="panel overflow-x-auto">
    <table className="w-full text-left">
      <thead>
        <tr className="bg-muted text-sm text-navy">
          {head.map((h) => (
            <th key={h} className="px-4 py-3 font-semibold">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-t border-border">
            {r.map((c, j) => (
              <td key={j} className="px-4 py-3 align-top">
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
async function ZipTable() {
  const z = await getZips();
  return (
    <>
      <T
        head={["ZIP code", "Counties", "Population", "Median household income", "Land area"]}
        rows={z.map((x) => [
          <Link key="l" className="font-bold text-primary underline" href={`/zip-codes/${x.slug}/`}>
            {x.slug}
          </Link>,
          x.counties.map((c) => c.replace(" County", "")).join(", "),
          num(x.population),
          usd(x.median_income),
          `${x.land_sq_mi} sq mi`,
        ])}
      />
      <p className="mt-2 text-sm text-muted-foreground">
        Population and income: {z[0]?.population_source}, {z[0]?.population_year}. The Census Bureau reports ZIP Code
        Tabulation Areas, which closely follow postal ZIP codes.
      </p>
    </>
  );
}
export async function Template({ p }: { p: Page }) {
  const c = p.config;
  switch (p.template) {
    case "zip-index": {
      const h = await getHoods();
      return (
        <>
          <AddressTool mode="zip" hoods={h.map((x) => ({ name: x.name, slug: x.slug, zip_code: x.zip_code }))} />
          <Section title="Katy ZIP codes compared">
            <ZipTable />
          </Section>
        </>
      );
    }
    case "map":
      return (
        <>
          <ExploreMap className="h-[600px]" />
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <TileLink href="/zip-codes/" icon={<Icon name="MapPin" />} title="ZIP code map" />
            <TileLink href="/map/counties/" icon={<Icon name="Map" />} title="County map" />
            <TileLink href="/map/city-limits/" icon={<Icon name="Landmark" />} title="City limits map" />
          </div>
        </>
      );
    case "counties":
      return <AddressTool mode="county" />;
    case "city-limits":
      return <AddressTool mode="city" />;
    case "population": {
      const y = c.city as {
          population: number;
          year: string;
          census_2020: number;
          median_income: number;
          median_home_value: number;
          median_age: number;
        },
        z = await getZips();
      return (
        <>
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["City of Katy population", num(y.population), y.year],
              ["2020 Census count", num(y.census_2020), "City of Katy"],
              ["Four Katy ZIP codes together", num(z.reduce((a, b) => a + (b.population ?? 0), 0)), y.year],
              ["City median age", String(y.median_age), y.year],
            ].map(([l, v, s]) => (
              <div key={l} className="panel p-5">
                <dt className="text-sm text-muted-foreground">{l}</dt>
                <dd className="mt-1 text-3xl font-extrabold text-navy">{v}</dd>
                <dd className="text-sm">{s}</dd>
              </div>
            ))}
          </dl>
          <Section title="Population by ZIP code">
            <ZipTable />
          </Section>
        </>
      );
    }
    case "time":
      return <LocalTime />;
    case "weather":
      return (
        <Weather
          path={p.path}
          view={c.view as WeatherView | undefined}
          place={c.place as string | undefined}
          lat={c.lat as number | undefined}
          lng={c.lng as number | undefined}
        />
      );
    case "prayer":
      return (
        <>
          <PrayerTool serverDay={katyToday()} />
          <Section title="Mosques in Katy">
            <TileLink href="/mosques/" icon={<Icon name="Moon" />} title="Mosque directory" sub="Addresses and map" />
          </Section>
        </>
      );
    case "travel-hub": {
      const d = (await getPages()).filter((x) => x.template === "distance");
      return (
        <>
          <DistanceCalculator />
          <Section title="Popular drives from Katy">
            <T
              head={["To", "Miles", "Drive time without traffic"]}
              rows={d.map((x) => {
                const k = x.config as { to: string; miles: number; minutes: number };
                return [
                  <Link key="l" className="font-semibold text-primary underline" href={x.path}>
                    {k.to}
                  </Link>,
                  k.miles.toFixed(0),
                  duration(k.minutes),
                ];
              })}
            />
          </Section>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <TileLink href="/travel/airports/" icon={<Icon name="Plane" />} title="Airports" />
            <TileLink href="/travel/hotels/" icon={<Icon name="Hotel" />} title="Hotels" />
            <TileLink href="/travel/pet-friendly-hotels/" icon={<Icon name="PawPrint" />} title="Pet-friendly hotels" />
            <TileLink href="/travel/extended-stay-hotels/" icon={<Icon name="BedDouble" />} title="Extended stay" />
            <TileLink href="/travel/car-rentals/" icon={<Icon name="Car" />} title="Car rentals" />
            <TileLink href="/travel/gas-prices/" icon={<Icon name="Fuel" />} title="Fuel costs" />
          </div>
        </>
      );
    }
    case "distance": {
      const k = c as { miles: number; minutes: number; to: string; line: [number, number][] },
        gas = await texasGas(),
        e = k.line[k.line.length - 1];
      return (
        <>
          <dl className="flex flex-wrap gap-x-14 gap-y-5">
            <div>
              <dt className="text-sm text-muted-foreground">Driving distance</dt>
              <dd className="text-4xl font-extrabold text-navy">{k.miles} miles</dd>
              <dd>{(k.miles * KM).toFixed(0)} km</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Drive time without traffic</dt>
              <dd className="text-4xl font-extrabold text-navy">{duration(k.minutes)}</dd>
              <dd>
                <a
                  className="text-primary underline"
                  rel="noopener"
                  href={`https://www.google.com/maps/dir/?api=1&origin=Katy,TX&destination=${encodeURIComponent(k.to + ", TX")}`}
                  data-track="directions_click"
                >
                  Check live traffic
                </a>
              </dd>
            </div>
          </dl>
          <MapView
            className="mt-6 h-[420px]"
            line={k.line}
            points={[
              { n: "Katy, TX", y: 29.7858, x: -95.8245 },
              { n: `${k.to}, TX`, y: e[1], x: e[0] },
            ]}
            label={`Route map from Katy to ${k.to}`}
          />
          <Section title="What will the trip cost in gas?">
            <FuelCalculator miles={k.miles} avg={gas} />
          </Section>
        </>
      );
    }
    case "airports": {
      const a = c.airports as Air[];
      return (
        <>
          <T
            head={["Airport", "Distance from Katy", "Drive time without traffic", "Good for"]}
            rows={a.map((x) => [
              <a key="a" className="font-semibold text-primary underline" href={x.url} rel="noopener">
                {x.name} ({x.code})
              </a>,
              `${x.miles} miles`,
              duration(x.minutes),
              x.note,
            ])}
          />
          <MapView
            className="mt-6 h-[380px]"
            points={[
              { n: "Katy, TX", y: 29.7858, x: -95.8245 },
              ...a.map((x) => ({ n: x.name, y: x.lat, x: x.lng, g: "Schools" })),
            ]}
          />
        </>
      );
    }
    case "gas": {
      const g = await texasGas();
      return (
        <>
          <FuelCalculator avg={g} />
          <p className="mt-4 rounded-lg bg-muted px-4 py-3 text-sm">
            {g ? (
              <>
                Texas average for regular gas: <strong>{usd(g.price, 2)}</strong> per gallon, week of {fmtDate(g.date)}{" "}
                (U.S. Energy Information Administration).
              </>
            ) : (
              "The weekly Texas average price is not connected yet. Enter the price you see at the pump."
            )}
          </p>
          <Section title="Gas stations">
            <TileLink
              href="/directory/gas-stations/"
              icon={<Icon name="Fuel" />}
              title="Gas stations in Katy"
              sub="Addresses and map"
            />
          </Section>
        </>
      );
    }
    case "things-hub":
      return <ThingsHub />;
    case "things-list":
      return <ThingsList kind={String(c.kind)} />;
    case "places":
      return <Places cat={String(c.cat)} sect={String(c.sect)} zip={c.zip as string | undefined} />;
    case "place-groups":
      return <PlaceGroups cat={String(c.cat)} sect={String(c.sect)} groups={(c.groups as PlaceGroup[]) ?? []} />;
    case "attraction": {
      const a = (await getAttractions()).find((x) => x.slug === c.attraction);
      return a ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <h2 className="sr-only">Location and details</h2>
          <AttractionCard a={a} />
          {a.latitude && (
            <MapView
              className="h-[280px]"
              points={[{ n: a.name, y: a.latitude, x: a.longitude!, a: a.address, g: "Attractions" }]}
            />
          )}
        </div>
      ) : null;
    }
    case "events":
      return <EventsPage category={(c.category as string) ?? null} />;
    case "restaurants-hub":
      return <CategoryHub section="restaurants" />;
    case "directory-hub":
      return <CategoryHub section="directory" />;
    case "shopping-hub":
      return (
        <>
          <div className="mb-6 grid gap-3 sm:grid-cols-2">
            <TileLink
              href="/shopping/katy-mills/"
              icon={<Icon name="ShoppingBag" />}
              title="Katy Mills"
              sub="Mall, movies and restaurants"
            />
            <TileLink
              href="/shopping/buc-ees/"
              icon={<Icon name="Fuel" />}
              title="Buc-ee’s"
              sub="Fuel, food and car wash"
            />
          </div>
          <CategoryHub section="shopping" />
        </>
      );
    case "living-hub": {
      const h = (await getHoods()).filter((x) => x.featured).slice(0, 6);
      return (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["/schools/", "GraduationCap", "Schools"],
              ["/neighborhoods/", "House", "Neighborhoods"],
              ["/jobs/", "Briefcase", "Jobs"],
              ["/utilities/", "Droplets", "Utilities"],
              ["/living/city-services/", "Landmark", "City services"],
              ["/libraries/", "Library", "Libraries"],
              ["/directory/apartments/", "Building2", "Apartments"],
              ["/prayer-times/", "Moon", "Prayer times"],
              ["/map/population/", "Users", "Population"],
              ["/living/questions/", "MessageSquare", "Questions about Katy"],
              ["/schools/summer-camps/", "Trees", "Summer camps"],
              ["/living/is-katy-sinking/", "House", "Is Katy sinking?"],
            ].map(([u, i, t]) => (
              <TileLink key={u} href={u} icon={<Icon name={i} />} title={t} />
            ))}
          </div>
          <Section title="Neighborhoods" href="/neighborhoods/" more="All Katy neighborhoods">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {h.map((x) => (
                <HoodCard key={x.id} h={x} />
              ))}
            </div>
          </Section>
        </>
      );
    }
    case "schools-hub":
      return <SchoolsHub />;
    case "schools-list":
      return <SchoolsList level={String(c.level)} />;
    case "jobs-hub":
    case "jobs-list":
      return <JobsHub filter={(c.filter as string) ?? null} />;
    case "utilities-hub":
      return (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <TileLink href="/utilities/water/" icon={<Icon name="Droplets" />} title="Water bills and service" />
          <TileLink href="/utilities/trash-pickup/" icon={<Icon name="Truck" />} title="Trash and recycling" />
          <TileLink href="/utilities/power-outage/" icon={<Icon name="Zap" />} title="Report a power outage" />
          <TileLink href="/utilities/internet/" icon={<Icon name="Globe" />} title="Internet providers" />
          <TileLink href="/living/city-services/" icon={<Icon name="Landmark" />} title="City and county services" />
          <TileLink href="/map/city-limits/" icon={<Icon name="MapPin" />} title="Am I inside the city?" />
        </div>
      );
    case "new-businesses": {
      const n = await newOpenings();
      return n.total ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {n.rows.map((b) => (
            <ListingCard key={b.id} b={b} />
          ))}
        </div>
      ) : (
        <Empty title="No confirmed openings yet">
          Opening a business in Katy? <Link href="/add-business/">Add it free</Link>.
        </Empty>
      );
    }
    case "deals":
      return <DealsPage kind={String(c.kind)} />;
    case "hoods":
      return <HoodsPage />;
    case "guides": {
      const a = await getArticles();
      return a.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <h2 className="sr-only">All guides</h2>
          {a.map((x) => (
            <ArticleCard key={x.id} a={x} />
          ))}
        </div>
      ) : (
        <Empty title="No guides published yet" />
      );
    }
    case "report":
      return <PublicForm kind="report" />;
    case "submit-event":
      return (await getSettings()).rules.event_submissions_open ? (
        <PublicForm kind="submit-event" />
      ) : (
        <Empty title="Submissions are closed for now">Please check back later.</Empty>
      );
    case "claim":
      return <ClaimSearch />;
    case "sitemap": {
      const [pg, cats, h, z] = await Promise.all([getPages(), getCounts(), getHoods(), getZips()]),
        g: [string, { href: string; label: string }[]][] = [
          ["Pages", pg.filter((x) => !x.noindex).map((x) => ({ href: x.path, label: x.h1 }))],
          ["Business categories", cats.filter((x) => x.n).map((x) => ({ href: x.path, label: x.name }))],
          ["Neighborhoods", h.map((x) => ({ href: `/neighborhoods/${x.slug}/`, label: x.name }))],
          ["ZIP codes", z.map((x) => ({ href: `/zip-codes/${x.slug}/`, label: x.name }))],
        ];
      return (
        <div className="space-y-10">
          {g.map(([t, l]) => (
            <section key={t}>
              <h2 className="text-xl font-bold">{t}</h2>
              <ul className="mt-3 gap-x-8 sm:columns-2 lg:columns-3">
                {l.map((x) => (
                  <li key={x.href}>
                    <Link href={x.href} className="inline-block py-1.5 text-primary hover:underline">
                      {x.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      );
    }
    default:
      return p.image_url ? (
        <figure>
          <div className="relative aspect-[2/1] overflow-hidden rounded-xl">
            <Pic
              src={p.image_url}
              alt={p.image_alt || p.h1}
              sizes="(max-width:1280px) 100vw, 1200px"
              className="object-cover"
            />
          </div>
          {p.image_credit && <figcaption className="mt-1 text-xs text-muted-foreground">{p.image_credit}</figcaption>}
        </figure>
      ) : null;
  }
}
export { CatGrid };
