import Link from "next/link";
import { AttractionCard, HoodCard, SchoolRow } from "@/components/site/cards";
import { Empty, Section, TileLink } from "@/components/site/bits";
import { Icon } from "@/components/site/icon";
import { MapView } from "@/components/site/map-view";
import { EventsBrowser } from "@/components/tools/events-calendar";
import {
  getAttractions,
  getCounts,
  getDeals,
  getEmployers,
  getEvents,
  getHoods,
  getJobs,
  getListings,
  getSchools,
  upcoming,
} from "@/lib/data";
import { DAYS, fmtDate, katyToday, usd } from "@/lib/format";
import { JsonLd, itemList } from "@/lib/seo";
import type { CatCount, Job } from "@/lib/types";
export const LEVELS: Record<string, string> = {
  elementary: "Elementary schools",
  middle: "Junior high schools",
  high: "High schools",
  private: "Private schools",
  daycare: "Daycare and preschool",
  other: "Other campuses",
};
export function CatGrid({ cats, all }: { cats: CatCount[]; all?: boolean }) {
  const c = cats.filter((x) => all || x.n > 0);
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {c.map((x) => (
        <TileLink
          key={x.path}
          href={x.path}
          icon={<Icon name={x.icon} />}
          title={x.name.replace(/ in Katy, Texas$/, "")}
          sub={`${x.n} place${x.n === 1 ? "" : "s"}`}
        />
      ))}
    </div>
  );
}
export async function CategoryHub({ section }: { section: string }) {
  const c = (await getCounts()).filter((x) => x.section === section);
  return <CatGrid cats={c} />;
}
export async function ThingsList({ kind }: { kind: string }) {
  const a = (await getAttractions()).filter((x) => x.kinds.includes(kind));
  if (!a.length)
    return (
      <Empty title="Nothing listed here yet">
        We are still checking places for this page. See <Link href="/things-to-do/">all things to do in Katy</Link>.
      </Empty>
    );
  return (
    <>
      <JsonLd data={itemList(a.map((x) => ({ name: x.name, href: `/attractions/${x.slug}/` })))} />
      <h2 className="sr-only">Places</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        {a.length} place{a.length > 1 ? "s" : ""}
      </p>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {a.map((x) => (
          <AttractionCard key={x.id} a={x} />
        ))}
      </div>
      <Section title="On the map">
        <MapView
          points={a
            .filter((x) => x.latitude)
            .map((x) => ({
              n: x.name,
              u: `/attractions/${x.slug}/`,
              y: x.latitude!,
              x: x.longitude!,
              a: x.address,
              i: x.kinds?.[0],
              g: "Attractions",
            }))}
        />
      </Section>
    </>
  );
}
const KINDS: [string, string, string][] = [
  ["parks", "Parks", "Trees"],
  ["kids", "With kids", "Smile"],
  ["free", "Free", "Ticket"],
  ["indoor", "Indoor", "House"],
  ["movie-theaters", "Movie theaters", "Clapperboard"],
  ["escape-rooms", "Escape rooms", "KeyRound"],
  ["bowling", "Bowling", "Bowling"],
  ["trampoline-parks", "Trampoline parks", "ToyBrick"],
  ["mini-golf", "Mini golf", "LandPlot"],
  ["go-karts", "Go karts", "Car"],
  ["skating", "Skating", "CircleDot"],
  ["bingo", "Bingo", "Ticket"],
  ["pumpkin-patches", "Pumpkin patches", "Carrot"],
  ["museums", "Museums", "Landmark"],
  ["golf", "Golf", "LandPlot"],
  ["date-night", "Date night", "UtensilsCrossed"],
  ["birthday-parties", "Birthday parties", "Gift"],
  ["splash-pads", "Splash pads", "Droplets"],
  ["playgrounds", "Playgrounds", "FerrisWheel"],
  ["water-parks", "Water parks", "Waves"],
  ["farmers-markets", "Farmers markets", "ShoppingBag"],
];
export async function ThingsHub() {
  const a = await getAttractions();
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {KINDS.map(([k, l, i]) => {
          const n = a.filter((x) => x.kinds.includes(k)).length;
          return n ? (
            <TileLink
              key={k}
              href={`/things-to-do/${k}/`}
              icon={<Icon name={i} />}
              title={l}
              sub={`${n} place${n > 1 ? "s" : ""}`}
            />
          ) : null;
        })}
      </div>
      <Section title="Popular in Katy">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {a
            .filter((x) => x.featured)
            .map((x) => (
              <AttractionCard key={x.id} a={x} />
            ))}
        </div>
      </Section>
    </>
  );
}
export async function EventsPage({ category }: { category: string | null }) {
  const ev = (await getEvents()).filter((e) => (!category || e.category === category) && upcoming(e).length);
  return (
    <>
      <h2 className="sr-only">Upcoming events</h2>
      {ev.length > 0 && <JsonLd data={itemList(ev.map((e) => ({ name: e.title, href: `/events/${e.slug}/` })))} />}
      <EventsBrowser events={ev} today={katyToday()} fixed={category ?? undefined} />
    </>
  );
}
export async function SchoolsList({ level }: { level: string }) {
  const s = (await getSchools()).filter((x) => x.level === level);
  if (!s.length)
    return (
      <Empty title="No schools listed yet">
        <Link href="/schools/">See all schools</Link>
      </Empty>
    );
  return (
    <>
      <JsonLd data={itemList(s.map((x) => ({ name: x.name, href: `/schools/${x.slug}/` })))} />
      <MapView
        className="h-[380px]"
        points={s
          .filter((x) => x.latitude)
          .map((x) => ({
            n: x.name,
            u: `/schools/${x.slug}/`,
            y: x.latitude!,
            x: x.longitude!,
            a: x.address,
            g: "Schools",
          }))}
      />
      <h2 className="sr-only">Schools</h2>
      <p className="mt-5 mb-3 text-sm text-muted-foreground">{s.length} listed</p>
      <ul className="panel divide-y divide-border">
        {s.map((x) => (
          <SchoolRow key={x.id} s={x} />
        ))}
      </ul>
    </>
  );
}
export async function SchoolsHub() {
  const s = await getSchools(),
    P: Record<string, string> = {
      elementary: "elementary",
      middle: "middle",
      high: "high-schools",
      private: "private",
      daycare: "daycare",
    };
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries(P).map(([l, p]) => (
          <TileLink
            key={l}
            href={`/schools/${p}/`}
            icon={<Icon name="GraduationCap" />}
            title={LEVELS[l]}
            sub={`${s.filter((x) => x.level === l).length} listed`}
          />
        ))}
        <TileLink
          href="/schools/calendar/"
          icon={<Icon name="CalendarDays" />}
          title="Katy ISD calendar"
          sub="2026–2027 key dates"
        />
      </div>
      <div className="mt-8">
        <MapView
          points={s
            .filter((x) => x.latitude)
            .map((x) => ({
              n: x.name,
              u: `/schools/${x.slug}/`,
              c: LEVELS[x.level],
              y: x.latitude!,
              x: x.longitude!,
              g: "Schools",
            }))}
        />
      </div>
    </>
  );
}
export async function HoodsPage() {
  const h = await getHoods();
  return (
    <>
      <JsonLd data={itemList(h.map((x) => ({ name: x.name, href: `/neighborhoods/${x.slug}/` })))} />
      <MapView
        points={h
          .filter((x) => x.latitude)
          .map((x) => ({
            n: x.name,
            u: `/neighborhoods/${x.slug}/`,
            y: x.latitude!,
            x: x.longitude!,
            c: x.zip_code,
            g: "Neighborhoods",
          }))}
      />
      <h2 className="mt-8 text-2xl font-bold">All neighborhoods</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {h.map((x) => (
          <HoodCard key={x.id} h={x} />
        ))}
      </div>
    </>
  );
}
export const pay = (j: Job) =>
  j.salary_min
    ? `${usd(j.salary_min, j.salary_unit === "HOUR" ? 2 : 0)}${j.salary_max ? ` to ${usd(j.salary_max, j.salary_unit === "HOUR" ? 2 : 0)}` : ""} per ${(j.salary_unit ?? "YEAR").toLowerCase()}`
    : "Pay not listed";
export const TYPE: Record<string, string> = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACTOR: "Contract",
  TEMPORARY: "Temporary",
  INTERN: "Internship",
};
export function JobRows({ jobs }: { jobs: Job[] }) {
  return (
    <ul className="panel divide-y divide-border">
      {jobs.map((j) => (
        <li
          key={j.id}
          className="relative flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 py-4 hover:bg-muted/60"
        >
          <div>
            <h3 className="font-bold">
              <Link href={`/jobs/${j.slug}/`} className="after:absolute after:inset-0">
                {j.title}
              </Link>
            </h3>
            <p className="text-sm">
              {j.employer_name}, {j.city}
            </p>
          </div>
          <p className="text-sm text-muted-foreground">
            {TYPE[j.employment_type]}. {pay(j)}. Posted {fmtDate(j.posted_at, { month: "short", day: "numeric" })}
          </p>
        </li>
      ))}
    </ul>
  );
}
const SEC: [string, string][] = [
  ["education", "Education"],
  ["government", "Government"],
  ["medical", "Hospitals and medical"],
  ["corporate", "Corporate"],
  ["retail", "Retail"],
];
export async function JobsHub({ filter }: { filter: string | null }) {
  const [jobs, emp] = await Promise.all([getJobs(), getEmployers()]),
    list = jobs.filter((j) =>
      filter === "city"
        ? j.is_city_job
        : filter === "part-time"
          ? j.employment_type === "PART_TIME"
          : filter === "medical"
            ? /nurs|medical|clinic|hospital|caregiver|dental|\blvn\b|\brn\b/i.test(j.title)
            : filter === "education"
              ? /teach|tutor|school|instructor|substitute/i.test(j.title)
              : true,
    );
  return (
    <>
      {list.length ? (
        <>
          <h2 className="mb-4 text-2xl font-bold">{filter ? "Current openings" : "Latest local job posts"}</h2>
          <JobRows jobs={list} />
        </>
      ) : (
        filter !== "city" && (
          <div className="panel flex flex-wrap items-center justify-between gap-4 p-5">
            <p>
              No local employers have posted {filter === "part-time" ? "part-time " : filter ? "these " : ""}jobs here
              yet. Use the employer links below.
            </p>
          </div>
        )
      )}
      <p className="mt-4">
        <Link href="/dashboard/submit-job/" prefetch={false} className="btn btn-outline">
          Post a job for free
        </Link>
      </p>
      {filter !== "city" && (
        <Section title="Careers pages for major Katy-area employers">
          <div className="grid gap-x-10 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
            {SEC.filter(([s]) =>
              filter === "part-time" ? s === "retail" || s === "education" : !filter || s === filter,
            ).map(([s, l]) => (
              <section key={s}>
                <h3 className="border-b-2 border-teal pb-2 font-bold">{l}</h3>
                <ul>
                  {emp
                    .filter((e) => e.sector === s)
                    .map((e) => (
                      <li key={e.id} className="border-b border-border py-2.5">
                        <a
                          href={e.careers_url}
                          rel="noopener"
                          data-track="apply_click"
                          data-label={e.name}
                          className="font-semibold text-primary hover:underline"
                        >
                          {e.name}
                        </a>
                        {e.note && <span className="block text-sm text-muted-foreground">{e.note}</span>}
                      </li>
                    ))}
                </ul>
              </section>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}
export async function DealsPage({ kind }: { kind: string }) {
  const d = (await getDeals()).filter((x) => x.kind === kind && (!x.starts_on || x.starts_on <= katyToday()));
  if (!d.length)
    return (
      <Empty title="No confirmed offers yet">
        We list an offer only after the business confirms it. Own a business?{" "}
        <Link href="/dashboard/business/offers/" prefetch={false}>
          Add an offer free
        </Link>
        .
      </Empty>
    );
  const row = (x: (typeof d)[number]) => (
    <li key={x.id} className="px-5 py-4">
      <h3 className="font-bold">{x.title}</h3>
      <p className="text-sm">
        {x.businesses && (
          <Link className="font-semibold text-primary underline" href={`/business/${x.businesses.slug}/`}>
            {x.businesses.name}
          </Link>
        )}
        {x.time_text ? `, ${x.time_text}` : ""}
      </p>
      {x.description && <p className="mt-1">{x.description}</p>}
      <p className="mt-1 text-sm text-muted-foreground">
        {[x.terms, x.ends_on && `Ends ${fmtDate(x.ends_on)}`, x.last_verified && `Checked ${fmtDate(x.last_verified)}`]
          .filter(Boolean)
          .join(". ")}
      </p>
    </li>
  );
  return kind === "deal" ? (
    <ul className="panel divide-y divide-border">{d.map(row)}</ul>
  ) : (
    <div className="space-y-8">
      {[1, 2, 3, 4, 5, 6, 0].map((i) => {
        const x = d.filter((q) => !q.days.length || q.days.includes(i));
        return x.length ? (
          <section key={i}>
            <h2 className="mb-3 text-xl font-bold">{DAYS[i]}</h2>
            <ul className="panel divide-y divide-border">{x.map(row)}</ul>
          </section>
        ) : null;
      })}
    </div>
  );
}
export const newOpenings = () => getListings({ opening: ["coming_soon", "newly_opened"], sort: "newest", lim: 60 });
/** True when a page would be empty, so it must not be indexed. */
export async function isEmpty(template: string, c: Record<string, unknown>) {
  if (template === "things-list") return !(await getAttractions()).some((a) => a.kinds.includes(String(c.kind)));
  if (template === "place-groups") {
    const have = new Set(
      (await getListings({ cat: String(c.cat), sect: String(c.sect), lim: 100 })).rows.map((x) => x.slug),
    );
    return !(c.groups as { slugs: string[] }[])?.some((g) => g.slugs.some((s) => have.has(s)));
  }
  if (template === "places")
    return !(await getListings({ cat: String(c.cat), sect: String(c.sect), zip: String(c.zip), lim: 1 })).total;
  if (template === "events")
    return !(await getEvents()).some((e) => (!c.category || e.category === c.category) && upcoming(e).length);
  if (template === "deals") return !(await getDeals()).some((d) => d.kind === c.kind);
  if (template === "new-businesses") return !(await newOpenings()).total;
  if (template === "schools-list") return !(await getSchools()).some((s) => s.level === c.level);
  return false;
}
