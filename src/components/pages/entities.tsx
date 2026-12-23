import { Pic } from "@/components/site/pic";
import Link from "next/link";
import { ExternalLink, MapPin, Navigation, Phone } from "lucide-react";
import { FavoriteButton, RecordView, ShareButton } from "@/components/site/actions";
import { ArticleCard, AttractionCard, ListingCard } from "@/components/site/cards";
import { LinkedFaqs, LinkedHtml, Related } from "@/components/site/related";
import { ring } from "@/lib/autolink";
import { Faqs, Html, PageHead, Section, Sources, TileLink } from "@/components/site/bits";
import { Icon, KIND_LABEL } from "@/components/site/icon";
import { MapView } from "@/components/site/map-view";
import { PageEntity } from "@/components/site/tracker";
import { CATS } from "@/components/tools/events-calendar";
import {
  getArticles,
  getAttractions,
  getBoundary,
  getHoods,
  getBestListings,
  getListings,
  getSchools,
  upcoming,
} from "@/lib/data";
import { SITE } from "@/lib/env";
import { directions, fmtDate, fmtTime, num, safeUrl, telHref, usd } from "@/lib/format";
import { JsonLd, abs } from "@/lib/seo";
import type { Article, Attraction, EventRow, Hood, Job, School, Zip } from "@/lib/types";
import { LEVELS, TYPE, pay } from "./lists";
const Facts = ({ rows }: { rows: [string, React.ReactNode][] }) => (
  <dl className="panel divide-y divide-border">
    {rows
      .filter(([, v]) => v)
      .map(([k, v]) => (
        <div key={k} className="grid grid-cols-[9.5rem_1fr] gap-3 px-5 py-3 text-[0.95rem]">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="font-medium text-navy">{v}</dd>
        </div>
      ))}
  </dl>
);
const addr = (x: { address: string | null; city: string | null; zip_code: string | null }) =>
  [x.address, `${x.city ?? "Katy"}, TX ${x.zip_code ?? ""}`.trim()].filter(Boolean).join(", ");
const postal = (x: { address: string | null; city: string | null; zip_code: string | null }) => ({
  "@type": "PostalAddress",
  ...(x.address ? { streetAddress: x.address } : {}),
  addressLocality: x.city ?? "Katy",
  addressRegion: "TX",
  ...(x.zip_code ? { postalCode: x.zip_code } : {}),
  addressCountry: "US",
});
const geo = (x: { latitude: number | null; longitude: number | null }) =>
  x.latitude ? { geo: { "@type": "GeoCoordinates", latitude: x.latitude, longitude: x.longitude } } : {};
const Photo = ({
  x,
  alt,
}: {
  x: { image_url: string | null; image_alt: string | null; image_credit: string | null };
  alt: string;
}) =>
  x.image_url ? (
    <figure className="mb-8">
      <div className="relative aspect-[2/1] overflow-hidden rounded-xl">
        <Pic
          src={x.image_url}
          alt={x.image_alt || alt}
          priority
          sizes="(max-width:1024px) 100vw, 800px"
          className="object-cover"
        />
      </div>
      {x.image_credit && <figcaption className="mt-1 text-xs text-muted-foreground">{x.image_credit}</figcaption>}
    </figure>
  ) : null;
export async function AttractionPage({ a }: { a: Attraction }) {
  const all = await getAttractions(),
    rel = all.filter((x) => x.id !== a.id && x.kinds[0] === a.kinds[0]).slice(0, 3),
    web = safeUrl(a.website);
  return (
    <>
      <PageEntity type="attraction" id={a.id} />
      <RecordView type="attraction" id={a.id} />
      <JsonLd
        data={{
          "@type": a.kinds[0] === "parks" ? "Park" : "TouristAttraction",
          name: a.name,
          url: abs(`/attractions/${a.slug}/`),
          ...(a.summary ? { description: a.summary } : {}),
          address: postal(a),
          ...geo(a),
          ...(a.phone ? { telephone: a.phone } : {}),
          ...(own(web) ? { sameAs: [web] } : {}),
          ...(a.is_free ? { isAccessibleForFree: true } : {}),
          ...(a.image_url ? { image: abs(a.image_url) } : {}),
        }}
      />
      <PageHead
        crumbs={[
          { label: "Things to Do", href: "/things-to-do/" },
          { label: a.name, href: `/attractions/${a.slug}/` },
        ]}
        h1={a.name}
        intro={
          a.summary ?? `${KIND_LABEL[a.kinds[0]] ?? "Attraction"} in ${a.city ?? "Katy"}, Texas ${a.zip_code ?? ""}.`
        }
      >
        <div className="mt-5 flex flex-wrap gap-2">
          {a.latitude && (
            <a
              className="btn btn-primary"
              href={directions(a.address ? a : { latitude: a.latitude, longitude: a.longitude }, a.name)}
              rel="noopener"
              target="_blank"
              data-track="directions_click"
              data-type="attraction"
              data-id={a.id}
            >
              <Navigation className="size-4" aria-hidden />
              Get directions
            </a>
          )}
          {web && (
            <a
              className="btn btn-outline"
              href={web}
              rel="noopener nofollow"
              target="_blank"
              data-track="website_click"
              data-type="attraction"
              data-id={a.id}
            >
              <ExternalLink className="size-4" aria-hidden />
              Website
            </a>
          )}
          {a.phone && (
            <a
              className="btn btn-outline"
              href={telHref(a.phone)}
              data-track="phone_click"
              data-type="attraction"
              data-id={a.id}
            >
              <Phone className="size-4" aria-hidden />
              {a.phone}
            </a>
          )}
          <FavoriteButton type="attraction" id={a.id} name={a.name} />
          <ShareButton title={a.name} id={a.id} type="attraction" />
        </div>
      </PageHead>
      <div className="wrap grid gap-10 pt-8 lg:grid-cols-[1fr_24rem]">
        <div>
          <Photo x={a} alt={a.name} />
          <LinkedHtml path={`/attractions/${a.slug}/`} html={a.body_html} />
          {a.latitude && (
            <MapView
              className="mt-2 h-[380px]"
              points={[{ n: a.name, y: a.latitude, x: a.longitude!, a: a.address, g: "Attractions" }]}
              zoom={14}
            />
          )}
          <LinkedFaqs path={`/attractions/${a.slug}/`} items={a.faqs} />
        </div>
        <aside>
          <Facts
            rows={[
              [
                "Type",
                a.kinds
                  .map((k) => KIND_LABEL[k])
                  .filter(Boolean)
                  .join(", "),
              ],
              ["Address", addr(a)],
              ["County", a.county],
              ["Price", a.price_info ?? (a.is_free ? "Free" : null)],
              ["Hours", a.hours_text],
              ["Indoor or outdoor", a.is_indoor ? "Indoor" : "Outdoor"],
              ["Good for kids", a.kid_friendly ? "Yes" : null],
              ["Accessibility", a.accessibility.join(", ")],
            ]}
          />
          {!a.hours_text && (
            <p className="mt-3 text-sm text-muted-foreground">
              We do not have confirmed hours. Check {web ? "the website" : "with the operator"} before you go.
            </p>
          )}
        </aside>
      </div>
      <div className="wrap">
        <Sources items={a.sources} checked={a.last_verified} />
        {rel.length > 0 && (
          <Section title="Similar places">
            <div className="grid gap-4 md:grid-cols-3">
              {rel.map((x) => (
                <AttractionCard key={x.id} a={x} />
              ))}
            </div>
          </Section>
        )}
        <Around name={a.name} at={a} />
        <Related path={`/attractions/${a.slug}/`} kind="attractions" zip={a.zip_code} />
      </div>
    </>
  );
}
export async function EventPage({ e }: { e: EventRow }) {
  const up = upcoming(e),
    next = up[0] ?? e.event_occurrences.at(-1),
    past = !up.length,
    web = safeUrl(e.website),
    tix = safeUrl(e.ticket_url);
  const g = next
    ? `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title)}&dates=${[next.starts_at, next.ends_at ?? next.starts_at].map((x) => new Date(x).toISOString().replace(/[-:]|\.\d{3}/g, "")).join("/")}&location=${encodeURIComponent([e.venue, addr(e)].filter(Boolean).join(", "))}&details=${encodeURIComponent(`${SITE}/events/${e.slug}/`)}`
    : "";
  return (
    <>
      <PageEntity type="event" id={e.id} />
      <RecordView type="event" id={e.id} />
      {!past && (
        <JsonLd
          data={up.slice(0, 10).map((o) => ({
            "@type": "Event",
            name: e.title,
            startDate: o.starts_at,
            ...(o.ends_at ? { endDate: o.ends_at } : {}),
            eventStatus: "https://schema.org/EventScheduled",
            eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
            location: { "@type": "Place", name: e.venue || `${e.city ?? "Katy"}, Texas`, address: postal(e) },
            ...(e.summary ? { description: e.summary } : {}),
            ...(e.organizer
              ? { organizer: { "@type": "Organization", name: e.organizer, ...(web ? { url: web } : {}) } }
              : {}),
            ...(e.image_url ? { image: [abs(e.image_url)] } : {}),
            ...(e.is_free ? { isAccessibleForFree: true } : {}),
          }))}
        />
      )}
      <PageHead
        crumbs={[
          { label: "Events", href: "/events/" },
          { label: e.title, href: `/events/${e.slug}/` },
        ]}
        h1={e.title}
        intro={e.summary}
      >
        {past && (
          <p className="mt-4 inline-block rounded-lg bg-[#FFF4DC] px-4 py-2 font-semibold text-[#5C3A00]">
            This event has ended.
          </p>
        )}
        {!past && next && (
          <div className="mt-5 flex flex-wrap gap-2">
            {tix && (
              <a
                className="btn btn-primary"
                href={tix}
                rel="noopener nofollow"
                target="_blank"
                data-track="website_click"
                data-type="event"
                data-id={e.id}
              >
                <ExternalLink className="size-4" aria-hidden />
                Tickets and details
              </a>
            )}
            <a
              className="btn btn-outline"
              href={g}
              rel="noopener"
              target="_blank"
              data-track="calendar_add"
              data-type="event"
              data-id={e.id}
            >
              Add to Google Calendar
            </a>
            <a
              className="btn btn-outline"
              href={`/api/ics/?event=${e.slug}`}
              data-track="calendar_add"
              data-type="event"
              data-id={e.id}
            >
              Apple or Outlook
            </a>
            <FavoriteButton type="event" id={e.id} name={e.title} />
            <ShareButton title={e.title} id={e.id} type="event" />
          </div>
        )}
      </PageHead>
      <div className="wrap grid gap-10 pt-8 lg:grid-cols-[1fr_24rem]">
        <div>
          <Photo x={e} alt={e.title} />
          <LinkedHtml path={`/events/${e.slug}/`} html={e.body_html} />
          {e.latitude && (
            <MapView
              className="mt-6 h-[340px]"
              points={[{ n: e.venue || e.title, y: e.latitude, x: e.longitude!, a: e.address, g: "Attractions" }]}
            />
          )}
          <LinkedFaqs path={`/events/${e.slug}/`} items={e.faqs} />
        </div>
        <aside>
          <Facts
            rows={[
              [
                "When",
                <ul key="w">
                  {(up.length ? up : e.event_occurrences).slice(0, 8).map((o) => (
                    <li key={o.id}>
                      {fmtDate(o.starts_at, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
                      {!o.all_day && (
                        <>
                          , {fmtTime(o.starts_at)}
                          {o.ends_at && ` to ${fmtTime(o.ends_at)}`}
                        </>
                      )}
                    </li>
                  ))}
                </ul>,
              ],
              [
                "Where",
                e.venue || e.address ? (
                  <>
                    {e.venue && <span className="block">{e.venue}</span>}
                    {e.address && addr(e)}
                  </>
                ) : (
                  "See the organizer’s page"
                ),
              ],
              ["Price", e.is_free ? "Free" : e.price_info],
              ["Category", CATS[e.category]],
              ["Organizer", e.organizer],
              [
                "Website",
                web && (
                  <a key="u" className="text-primary underline" href={web} rel="noopener nofollow">
                    Official page
                  </a>
                ),
              ],
            ]}
          />
        </aside>
      </div>
      <div className="wrap">
        <Sources items={e.sources} checked={e.last_verified} />
        <Related path={`/events/${e.slug}/`} kind="attractions" />
      </div>
    </>
  );
}
export async function SchoolPage({ s }: { s: School }) {
  const all = await getSchools(),
    same = all.filter((x) => x.level === s.level),
    zip = same.filter((x) => x.zip_code === s.zip_code),
    local = s.zip_code && zip.length > 1,
    // One from the full list, so a school that is the only one of its kind or ZIP code is linked too.
    me = (x: School) => x.id === s.id,
    near = [...new Set([...(local ? ring(zip, me, 3) : []), ...ring(all, me, 1), ...ring(same, me, 6)])].slice(0, 6),
    lp = { elementary: "elementary", middle: "middle", high: "high-schools", private: "private", daycare: "daycare" }[
      s.level
    ],
    web = safeUrl(s.website);
  return (
    <>
      <PageEntity type="school" id={s.id} />
      <JsonLd
        data={{
          "@type":
            { elementary: "ElementarySchool", middle: "MiddleSchool", high: "HighSchool", daycare: "Preschool" }[
              s.level
            ] ?? "School",
          name: s.name,
          url: abs(`/schools/${s.slug}/`),
          ...(s.summary ? { description: s.summary } : {}),
          ...(own(web) ? { sameAs: [web] } : {}),
          ...(s.district ? { parentOrganization: { "@type": "EducationalOrganization", name: s.district } } : {}),
          address: postal(s),
          ...geo(s),
          ...(s.phone ? { telephone: s.phone } : {}),
        }}
      />
      <PageHead
        crumbs={[
          { label: "Schools", href: "/schools/" },
          ...(lp ? [{ label: LEVELS[s.level], href: `/schools/${lp}/` }] : []),
          { label: s.name, href: `/schools/${s.slug}/` },
        ]}
        h1={s.name}
        intro={s.summary}
      >
        <div className="mt-5 flex flex-wrap gap-2">
          {s.phone && (
            <a className="btn btn-primary" href={telHref(s.phone)}>
              <Phone className="size-4" aria-hidden />
              {s.phone}
            </a>
          )}
          <a className="btn btn-outline" href={directions(s, s.name)} rel="noopener" target="_blank">
            <Navigation className="size-4" aria-hidden />
            Get directions
          </a>
          {web && (
            <a className="btn btn-outline" href={web} rel="noopener" target="_blank">
              {s.district?.startsWith("Katy") ? "Katy ISD website" : "Website"}
            </a>
          )}
          <ShareButton title={s.name} id={s.id} type="school" />
        </div>
      </PageHead>
      <div className="wrap grid gap-10 pt-8 lg:grid-cols-[1fr_24rem]">
        <div>
          <LinkedHtml path={`/schools/${s.slug}/`} html={s.body_html} />
          {s.latitude && (
            <MapView
              className="h-[380px]"
              points={[{ n: s.name, y: s.latitude, x: s.longitude!, a: s.address, g: "Schools" }]}
            />
          )}
          <LinkedFaqs path={`/schools/${s.slug}/`} items={s.faqs} />
        </div>
        <aside>
          <Facts
            rows={[
              ["Level", LEVELS[s.level].replace(/ schools?$/, "")],
              ["Grades", s.grades],
              ["District", s.district],
              ["Address", addr(s)],
              ["County", s.county],
            ]}
          />
          <p className="mt-3 text-sm text-muted-foreground">
            Attendance zones follow the exact address. Confirm with the district.
          </p>
        </aside>
      </div>
      <div className="wrap">
        <Sources items={s.sources} checked={s.last_verified} />
        {near.length > 0 && (
          <Section title="More schools">
            <div className="grid gap-3 md:grid-cols-3">
              {near.map((x) => (
                <TileLink
                  key={x.id}
                  href={`/schools/${x.slug}/`}
                  icon={<Icon name="GraduationCap" />}
                  title={x.name}
                  sub={x.address ?? undefined}
                />
              ))}
            </div>
          </Section>
        )}
        <Around name={s.name} at={s} places />
        <Related path={`/schools/${s.slug}/`} kind="schools" zip={s.zip_code} />
      </div>
    </>
  );
}
/** True for a page about the place itself, not the homepage of its school district or city. */
const own = (u: string | null | undefined) => Boolean(u && new URL(u).pathname.length > 1);
/** Real places close to a school or attraction, nearest first. */
async function Around({
  name,
  at,
  places,
}: {
  name: string;
  at: { latitude: number | null; longitude: number | null };
  places?: boolean;
}) {
  if (!at.latitude || !at.longitude) return null;
  const far = (x: { latitude: number | null; longitude: number | null }) =>
      x.latitude ? Math.hypot((x.latitude - at.latitude!) * 69, (x.longitude! - at.longitude!) * 60) : 99,
    near = <T extends { latitude: number | null; longitude: number | null }>(l: T[], max: number, n: number) =>
      l
        .filter((x) => far(x) < max)
        .sort((a, b) => far(a) - far(b))
        .slice(0, n),
    [biz, hoods, att] = await Promise.all([
      getBestListings({ lat: at.latitude, lng: at.longitude, radius_mi: 2, sort: "distance" }, 6),
      getHoods(),
      places ? getAttractions() : [],
    ]),
    h = near(hoods, 3, 3),
    a = near(att, 3, 3);
  return (
    <>
      {h.length > 0 && (
        <Section title={`Neighborhoods near ${name}`}>
          <ul className="flex flex-wrap gap-2">
            {h.map((x) => (
              <li key={x.id}>
                <Link className="chip" href={`/neighborhoods/${x.slug}/`}>
                  {x.name}, {far(x).toFixed(1)} miles
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {a.length > 0 && (
        <Section title={`Parks and things to do near ${name}`}>
          <div className="grid gap-4 md:grid-cols-3">
            {a.map((x) => (
              <AttractionCard key={x.id} a={x} />
            ))}
          </div>
        </Section>
      )}
      {biz.rows.length > 0 && (
        <Section title={`Businesses near ${name}`}>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {biz.rows.map((b) => (
              <ListingCard key={b.id} b={b} />
            ))}
          </div>
        </Section>
      )}
    </>
  );
}
export async function HoodPage({ h }: { h: Hood }) {
  const near = (y: number | null, x: number | null) =>
      y && h.latitude ? Math.hypot((y - h.latitude) * 69, (x! - h.longitude!) * 60) : 99,
    [sch, att, biz, hoods] = await Promise.all([
      getSchools(),
      getAttractions(),
      getBestListings({ lat: h.latitude!, lng: h.longitude!, radius_mi: 2.5, sort: "best" }, 6),
      getHoods(),
    ]);
  const s = sch
      .filter((x) => near(x.latitude, x.longitude) < 3 && ["elementary", "middle", "high"].includes(x.level))
      .sort((a, b) => near(a.latitude, a.longitude) - near(b.latitude, b.longitude))
      .slice(0, 6),
    a = att
      .filter((x) => near(x.latitude, x.longitude) < 3)
      .sort((p, q) => near(p.latitude, p.longitude) - near(q.latitude, q.longitude))
      .slice(0, 3),
    web = safeUrl(h.website),
    o = hoods
      .filter((x) => x.id !== h.id)
      .sort((p, q) => near(p.latitude, p.longitude) - near(q.latitude, q.longitude))
      .slice(0, 4);
  return (
    <>
      <JsonLd
        data={{
          "@type": "Place",
          name: `${h.name}, Katy, Texas`,
          url: abs(`/neighborhoods/${h.slug}/`),
          description: h.summary,
          ...geo(h),
        }}
      />
      <PageHead
        crumbs={[
          { label: "Neighborhoods", href: "/neighborhoods/" },
          { label: h.name, href: `/neighborhoods/${h.slug}/` },
        ]}
        h1={`${h.name}, Katy, Texas`}
        intro={h.summary}
      />
      <div className="wrap grid gap-10 pt-8 lg:grid-cols-[1fr_24rem]">
        <div>
          <Photo x={h} alt={h.name} />
          <LinkedHtml path={`/neighborhoods/${h.slug}/`} html={h.body_html} />
          {h.latitude && (
            <MapView
              className="mt-6 h-[380px]"
              fit={false}
              zoom={12.6}
              pin={{ lat: h.latitude, lng: h.longitude! }}
              points={[
                ...s.map((x) => ({
                  n: x.name,
                  u: `/schools/${x.slug}/`,
                  y: x.latitude!,
                  x: x.longitude!,
                  g: "Schools",
                })),
                ...a.map((x) => ({
                  n: x.name,
                  u: `/attractions/${x.slug}/`,
                  y: x.latitude!,
                  x: x.longitude!,
                  g: "Parks",
                })),
              ]}
            />
          )}
        </div>
        <aside>
          <Facts
            rows={[
              [
                "ZIP code",
                h.zip_code && (
                  <Link key="z" className="text-primary underline" href={`/zip-codes/${h.zip_code}/`}>
                    {h.zip_code}
                  </Link>
                ),
              ],
              ["County", h.county],
              ["City limits", h.in_city_limits ? "Inside the City of Katy" : "Outside the City of Katy"],
              [
                "Website",
                web && (
                  <a key="w" className="text-primary underline" href={web} rel="noopener nofollow">
                    Community site
                  </a>
                ),
              ],
              ...h.facts.map((f) => [f.q, f.a] as [string, string]),
            ]}
          />
          <p className="mt-3 text-sm text-muted-foreground">
            These describe the center of the neighborhood. Large communities can cross ZIP code and county lines, so{" "}
            <Link className="underline" href="/map/counties/">
              check the exact address
            </Link>
            .
          </p>
        </aside>
      </div>
      <div className="wrap">
        {s.length > 0 && (
          <Section title="Public schools nearby" href="/schools/" more="All Katy schools">
            <div className="grid gap-3 md:grid-cols-3">
              {s.map((x) => (
                <TileLink
                  key={x.id}
                  href={`/schools/${x.slug}/`}
                  icon={<Icon name="GraduationCap" />}
                  title={x.name}
                  sub={`Grades ${x.grades}`}
                />
              ))}
            </div>
            <p className="mt-3 text-sm text-muted-foreground">Nearby does not mean zoned. Ask the district.</p>
          </Section>
        )}
        {a.length > 0 && (
          <Section title="Things to do nearby">
            <div className="grid gap-4 md:grid-cols-3">
              {a.map((x) => (
                <AttractionCard key={x.id} a={x} />
              ))}
            </div>
          </Section>
        )}
        {biz.rows.length > 0 && (
          <Section title="Businesses nearby" href={`/search/?hood=${h.slug}`} more={`All businesses in ${h.name}`}>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {biz.rows.map((b) => (
                <ListingCard key={b.id} b={{ ...b, miles: null }} />
              ))}
            </div>
          </Section>
        )}
        <Section title="Other neighborhoods">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {o.map((x) => (
              <TileLink
                key={x.id}
                href={`/neighborhoods/${x.slug}/`}
                icon={<Icon name="House" />}
                title={x.name}
                sub={x.zip_code ?? undefined}
              />
            ))}
          </div>
        </Section>
        <Related
          path={`/neighborhoods/${h.slug}/`}
          kind="area"
          zip={h.zip_code}
          skip={o.map((x) => `/neighborhoods/${x.slug}/`)}
        />
        <LinkedFaqs path={`/neighborhoods/${h.slug}/`} items={h.faqs} />
        <Sources items={h.sources} checked={h.last_verified} />
      </div>
    </>
  );
}
export async function ZipPage({ z }: { z: Zip }) {
  const [sch, hoods, biz, shape] = await Promise.all([
      getSchools(),
      getHoods(),
      getListings({ zip: z.slug, lim: 6 }),
      getBoundary("zip", z.slug),
    ]),
    s = sch.filter((x) => x.zip_code === z.slug && ["elementary", "middle", "high"].includes(x.level)),
    h = hoods.filter((x) => x.zip_code === z.slug);
  return (
    <>
      <JsonLd
        data={{
          "@type": "Place",
          name: `ZIP code ${z.slug}, Katy, Texas`,
          ...(z.summary ? { description: z.summary } : {}),
          url: abs(`/zip-codes/${z.slug}/`),
          address: {
            "@type": "PostalAddress",
            postalCode: z.slug,
            addressLocality: "Katy",
            addressRegion: "TX",
            addressCountry: "US",
          },
          ...geo(z),
        }}
      />
      <PageHead
        crumbs={[
          { label: "ZIP Codes", href: "/zip-codes/" },
          { label: z.slug, href: `/zip-codes/${z.slug}/` },
        ]}
        h1={`Katy, TX ${z.slug}: ZIP Code Map and Facts`}
        intro={z.summary}
      />
      <div className="wrap grid gap-10 pt-8 lg:grid-cols-[1fr_24rem]">
        <div>
          <MapView className="h-[440px]" shapes={shape} label={`Map of ZIP code ${z.slug}`} />
          <div className="mt-8">
            <LinkedHtml path={`/zip-codes/${z.slug}/`} html={z.body_html} />
          </div>
        </div>
        <aside>
          <Facts
            rows={[
              ["Counties", z.counties.join(", ")],
              ["Population", num(z.population)],
              ["2020 Census", num(z.census_2020)],
              ["Median age", z.median_age],
              ["Median household income", usd(z.median_income)],
              ["Median home value", usd(z.median_home_value)],
              ["Land area", `${z.land_sq_mi} square miles`],
            ]}
          />
          <p className="mt-3 text-sm text-muted-foreground">
            Source:{" "}
            {z.population_url ? (
              <a className="underline" href={z.population_url} rel="noopener">
                {z.population_source}
              </a>
            ) : (
              z.population_source
            )}
            , {z.population_year}.
          </p>
        </aside>
      </div>
      <div className="wrap">
        {h.length > 0 && (
          <Section title={`Neighborhoods in ${z.slug}`} href="/neighborhoods/" more="All Katy neighborhoods">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {h.map((x) => (
                <TileLink key={x.id} href={`/neighborhoods/${x.slug}/`} icon={<Icon name="House" />} title={x.name} />
              ))}
            </div>
          </Section>
        )}
        {s.length > 0 && (
          <Section title={`Public schools in ${z.slug}`} href="/schools/" more="All Katy schools">
            <ul className="gap-x-8 sm:columns-2 lg:columns-3">
              {s.map((x) => (
                <li key={x.id}>
                  <Link className="inline-block py-1.5 text-primary hover:underline" href={`/schools/${x.slug}/`}>
                    {x.name}
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}
        <Section
          title={`Businesses in ${z.slug}`}
          href={`/search/?zip=${z.slug}`}
          more={`See all ${biz.total} businesses in ${z.slug}`}
        >
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {biz.rows.map((b) => (
              <ListingCard key={b.id} b={b} />
            ))}
          </div>
        </Section>
        <Related path={`/zip-codes/${z.slug}/`} kind="area" />
        <LinkedFaqs
          path={`/zip-codes/${z.slug}/`}
          items={
            z.faqs.length
              ? z.faqs
              : [
                  {
                    q: `What county is ${z.slug} in?`,
                    a: `${z.slug} is in ${new Intl.ListFormat("en-US").format(z.counties)}.`,
                  },
                  {
                    q: `What is the population of ${z.slug}?`,
                    a: `About ${num(z.population)} people, by the Census Bureau’s ${z.population_year} estimate.`,
                  },
                ]
          }
        />
        <Sources items={z.sources} checked={z.last_verified} />
      </div>
    </>
  );
}
export async function ArticlePage({ a }: { a: Article }) {
  const o = ring(await getArticles(), (x) => x.id === a.id, 3);
  return (
    <>
      <JsonLd
        data={{
          "@type": "Article",
          headline: a.title,
          description: a.meta_description ?? a.excerpt,
          datePublished: a.published_at,
          dateModified: a.updated_at,
          author: { "@type": "Organization", name: a.author_name },
          publisher: { "@type": "Organization", name: "Explore Katy TX", url: SITE },
          mainEntityOfPage: abs(`/guides/${a.slug}/`),
          ...(a.image_url ? { image: abs(a.image_url) } : {}),
        }}
      />
      <PageHead
        crumbs={[
          { label: "Guides", href: "/guides/" },
          { label: a.title, href: `/guides/${a.slug}/` },
        ]}
        h1={a.title}
        intro={a.excerpt}
      >
        <p className="mt-4 text-sm text-muted-foreground">
          By {a.author_name}. Published {fmtDate(a.published_at)}
        </p>
      </PageHead>
      <div className="wrap pt-8">
        <div className="max-w-3xl">
          <Photo x={a} alt={a.title} />
        </div>
        <LinkedHtml path={`/guides/${a.slug}/`} html={a.body_html} />
        <LinkedFaqs path={`/guides/${a.slug}/`} items={a.faqs} />
        <Sources items={a.sources} checked={a.last_verified} />
        {o.length > 0 && (
          <Section title="More guides">
            <div className="grid gap-4 md:grid-cols-3">
              {o.map((x) => (
                <ArticleCard key={x.id} a={x} />
              ))}
            </div>
          </Section>
        )}
        <Related path={`/guides/${a.slug}/`} kind="guides" />
      </div>
    </>
  );
}
export function JobPage({ j }: { j: Job }) {
  const u = safeUrl(j.apply_url);
  return (
    <>
      <PageEntity type="job" id={j.id} />
      <JsonLd
        data={{
          "@type": "JobPosting",
          title: j.title,
          description: j.description_html,
          datePosted: j.posted_at,
          validThrough: j.expires_at + "T23:59:59-06:00",
          employmentType: j.employment_type,
          hiringOrganization: { "@type": "Organization", name: j.employer_name },
          jobLocation: {
            "@type": "Place",
            address: postal({ address: j.address, city: j.city, zip_code: j.zip_code }),
          },
          ...(j.salary_min
            ? {
                baseSalary: {
                  "@type": "MonetaryAmount",
                  currency: "USD",
                  value: {
                    "@type": "QuantitativeValue",
                    minValue: j.salary_min,
                    ...(j.salary_max ? { maxValue: j.salary_max } : {}),
                    unitText: j.salary_unit,
                  },
                },
              }
            : {}),
        }}
      />
      <PageHead
        crumbs={[
          { label: "Jobs", href: "/jobs/" },
          { label: j.title, href: `/jobs/${j.slug}/` },
        ]}
        h1={j.title}
        intro={`${j.employer_name}, ${j.city ?? "Katy"}, Texas`}
      >
        <div className="mt-5">
          {u ? (
            <a
              className="btn btn-primary"
              href={u}
              rel="noopener nofollow"
              target="_blank"
              data-track="apply_click"
              data-type="job"
              data-id={j.id}
            >
              Apply on the employer’s site
            </a>
          ) : (
            j.apply_email && (
              <a
                className="btn btn-primary"
                href={`mailto:${j.apply_email}?subject=${encodeURIComponent(j.title)}`}
                data-track="apply_click"
                data-type="job"
                data-id={j.id}
              >
                Apply by email
              </a>
            )
          )}
        </div>
      </PageHead>
      <div className="wrap grid gap-10 pt-8 lg:grid-cols-[1fr_24rem]">
        <Html html={j.description_html} />
        <aside>
          <Facts
            rows={[
              ["Pay", pay(j)],
              ["Type", TYPE[j.employment_type]],
              [
                "Location",
                <span key="l" className="flex gap-1">
                  <MapPin className="mt-1 size-4 shrink-0" aria-hidden />
                  {addr({ address: j.address, city: j.city, zip_code: j.zip_code })}
                </span>,
              ],
              ["Posted", fmtDate(j.posted_at)],
              ["Closes", fmtDate(j.expires_at)],
            ]}
          />
        </aside>
      </div>
    </>
  );
}
