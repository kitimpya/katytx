import { GooglePhoto, MapSlot } from "@/components/site/google-photo";
import type { Metadata } from "next";
import { Pic } from "@/components/site/pic";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { BadgeCheck, CalendarCheck, ExternalLink, Globe, MapPin, Navigation, Phone } from "lucide-react";
import { FavoriteButton, RecordView, ShareButton } from "@/components/site/actions";
import { Crumbs, Faqs, Section, Stars, TileLink } from "@/components/site/bits";
import { InquiryForm, OpenBadge, ReportReview, ReviewForm } from "@/components/site/business-widgets";
import { ListingCard } from "@/components/site/cards";
import { Icon } from "@/components/site/icon";
import { MapView } from "@/components/site/map-view";
import { PageEntity } from "@/components/site/tracker";
import { getAround, getBusiness, getListings, getRedirect, getSlugs, hasSubstance, milesBetween } from "@/lib/data";
import { addDays, directions, fmtDate, host, katyToday, safeUrl, telHref } from "@/lib/format";
import { label, schemaHours, slots, week } from "@/lib/hours";
import { held } from "@/lib/badges";
import { kindOf, schemaType, usualHours } from "@/lib/kinds";
import { LinkedFaqs, LinkedText, Related } from "@/components/site/related";
import { catName } from "@/lib/links";
import { JsonLd, abs, fit, meta } from "@/lib/seo";
import type { Business } from "@/lib/types";
export const revalidate = 3600;
/** The build makes the first 700 listings. The rest are made on their first visit and then kept. */
export const generateStaticParams = async () =>
  (await getSlugs().catch(() => [])).slice(0, 700).map((slug) => ({ slug }));
type P = { params: Promise<{ slug: string }> };
const main = (b: Business) => b.business_locations.find((l) => l.is_primary) ?? b.business_locations[0];
const full = (l?: Business["business_locations"][number]) =>
  l ? [l.address, `${l.city ?? "Katy"}, TX ${l.zip_code ?? ""}`.trim()].filter(Boolean).join(", ") : "Katy, Texas";
const article = (s: string) => (/^[aeiou]/i.test(s) ? "an" : "a");
const auto = (b: Business) => {
  const l = main(b),
    k = kindOf(b.categories);
  return `${b.name} is ${article(k)} ${k} ${l?.address ? `at ${full(l)}` : `in the Katy, Texas ${l?.zip_code ?? ""} area`}.`;
};
/** Answers made only from what the listing holds. */
const questions = (
  b: Business,
  others: { name: string; address: string | null }[],
  near: { name: string; miles: number }[],
) => {
  const l = main(b),
    q: { q: string; a: string }[] = [];
  if (l?.address)
    q.push({
      q: `Where is ${b.name} in Katy?`,
      a: `${b.name} is at ${full(l)}${l.neighborhoods ? `, near ${l.neighborhoods.name}` : ""}${l.county ? `. That is in ${l.county.replace(/ County$/, "")} County` : ""}.`,
    });
  if (b.phone) q.push({ q: `What is the phone number of ${b.name}?`, a: `The number is ${b.phone}.` });
  const h = l?.business_hours ?? [];
  if (h.some((x) => x.day != null))
    q.push({
      q: `What time does ${b.name} open and close?`,
      a: `${week(h)
        .map((d) => `${d.day}: ${label(d.h)}`)
        .join(". ")}. Holiday hours can be different.`,
    });
  if (others.length)
    q.push({
      q: `How many ${b.name} locations do you list around Katy?`,
      a: `${others.length + 1}. The others are at ${others
        .slice(0, 4)
        .map((x) => x.address)
        .join("; ")}${others.length > 4 ? "; and more" : ""}.`,
    });
  if (near.length > 1)
    q.push({
      q: `What is near ${b.name}?`,
      a: `${near
        .slice(0, 3)
        .map((x) => `${x.name} (${x.miles || "less than 0.1"} mi)`)
        .join(", ")}.`,
    });
  return q;
};
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const b = await getBusiness((await params).slug);
  if (!b) return { title: "Business not found", robots: { index: false } };
  const l = main(b),
    k = kindOf(b.categories),
    what = k[0].toUpperCase() + k.slice(1),
    city = l?.city ?? "Katy",
    street = l?.address?.replace(/,?\s+(suite|ste|unit|bldg|building|#).*$/i, ""),
    has = [
      b.phone && "phone number",
      l?.business_hours.length && "opening hours",
      l?.latitude && "map",
      b.website && "website",
    ].filter(Boolean) as string[],
    see = has.length ? `See its ${has.length > 1 ? `${has.slice(0, -1).join(", ")} and ${has.at(-1)}` : has[0]}.` : "";
  return meta({
    title:
      b.seo_title ??
      (street
        ? fit(
            `${b.name}, ${street}, ${city}, TX: ${what}`,
            `${b.name}, ${l!.address}, ${city}, TX`,
            `${b.name}, ${street}, ${city}, TX`,
            `${b.name}, ${street}`,
            b.slug.length > b.name.length + 3 ? `${b.name}, ${street}` : `${b.name}, ${city}, TX`,
          )
        : fit(`${b.name}, Katy, TX ${l?.zip_code ?? ""}: ${what}`, `${b.name}, Katy, TX ${l?.zip_code ?? ""}`.trim())),
    description:
      b.meta_description ??
      b.summary ??
      (auto(b).length + see.length < 158
        ? `${auto(b)} ${see}${auto(b).length + see.length < 90 ? " Compare it with similar places nearby." : ""}`
        : auto(b)
      ).trim(),
    path: `/business/${b.slug}/`,
    image: b.cover_url,
    noindex: !hasSubstance(b),
  });
}
export default async function Page({ params }: P) {
  const slug = (await params).slug,
    b = await getBusiness(slug);
  if (!b) {
    const to = await getRedirect(`/business/${slug}/`);
    if (to) permanentRedirect(to);
    notFound();
  }
  const l = main(b),
    at = l?.latitude ? { lat: l.latitude, lng: l.longitude! } : null,
    [{ near, same: others }, kin] = await Promise.all([
      getAround(b.slug, b.name, at),
      // The same list for every page of a category, put in order of distance here.
      b.categories ? getListings({ cat: b.categories.slug, sect: b.categories.section, lim: 100 }) : { rows: [] },
    ]),
    rel = kin.rows
      .filter((x) => x.id !== b.id && (x.address || x.summary))
      .map((x) => ({
        ...x,
        miles: at && x.latitude ? milesBetween(at, { lat: x.latitude, lng: x.longitude! }) : null,
      }))
      .sort((x, y) => (at ? (x.miles ?? 99) - (y.miles ?? 99) : 0))
      .slice(0, 6);
  const asks = questions(b, others, near);
  const t = b.categories?.section === "restaurants" ? "restaurant" : "business",
    web = safeUrl(b.website),
    book = safeUrl(b.booking_url),
    today = katyToday(),
    badges = held(b, today),
    h = l?.business_hours ?? [],
    T = (type: string, lab?: string) => ({ "data-track": type, "data-type": t, "data-id": b.id, "data-label": lab }),
    soc = (
      [
        ["Facebook", b.facebook],
        ["Instagram", b.instagram],
        ["X", b.x_url],
        ["YouTube", b.youtube],
      ] as const
    )
      .map(([n, u]) => [n, safeUrl(u)] as const)
      .filter(([, u]) => u);
  const ld = {
    "@type": schemaType(b.categories),
    "@id": abs(`/business/${b.slug}/#business`),
    name: b.name,
    url: abs(`/business/${b.slug}/`),
    description: b.summary ?? auto(b),
    ...(l?.latitude ? { hasMap: `https://www.google.com/maps/search/?api=1&query=${l.latitude},${l.longitude}` } : {}),
    address: {
      "@type": "PostalAddress",
      ...(l?.address ? { streetAddress: l.address } : {}),
      addressLocality: l?.city ?? "Katy",
      addressRegion: "TX",
      ...(l?.zip_code ? { postalCode: l.zip_code } : {}),
      addressCountry: "US",
    },
    ...(l?.latitude ? { geo: { "@type": "GeoCoordinates", latitude: l.latitude, longitude: l.longitude } } : {}),
    ...(b.phone ? { telephone: b.phone } : {}),
    ...(web || soc.length ? { sameAs: [web, ...soc.map(([, u]) => u)].filter(Boolean) } : {}),
    ...(b.price_range ? { priceRange: "$".repeat(b.price_range) } : {}),
    ...(b.cover_url || b.logo_url ? { image: abs((b.cover_url || b.logo_url)!) } : {}),
    ...(schemaHours(h).length ? { openingHoursSpecification: schemaHours(h) } : {}),
    ...(b.rating_count
      ? {
          aggregateRating: { "@type": "AggregateRating", ratingValue: b.rating_avg, reviewCount: b.rating_count },
          review: b.reviews.slice(0, 5).map((r) => ({
            "@type": "Review",
            author: { "@type": "Person", name: r.author_name },
            datePublished: r.created_at.slice(0, 10),
            reviewRating: { "@type": "Rating", ratingValue: r.rating },
            reviewBody: r.body,
          })),
        }
      : {}),
  };
  const facts = (
    [
      ["Price range", b.price_range ? "$".repeat(b.price_range) : ""],
      ["Payment", b.payment_methods.join(", ")],
      ["Parking", b.parking],
      ["Accessibility", b.accessibility.join(", ")],
      ["Amenities", b.amenities.join(", ")],
      [
        "Neighborhood",
        l?.neighborhoods && (
          <Link key="n" className="text-primary underline" href={`/neighborhoods/${l.neighborhoods.slug}/`}>
            {l.neighborhoods.name} area
          </Link>
        ),
      ],
      ["County", l?.county],
    ] as [string, React.ReactNode][]
  ).filter(([, v]) => v);
  return (
    <>
      <PageEntity type={t} id={b.id} />
      <RecordView type={t} id={b.id} />
      <JsonLd data={ld} />
      <div className="border-b border-border bg-white">
        <div
          className={`wrap grid gap-x-12 gap-y-6 py-6 sm:py-8 ${b.cover_url ? "lg:grid-cols-[1fr_minmax(0,31rem)]" : ""}`}
        >
          <div className="flex min-w-0 flex-col">
            <Crumbs
              items={[
                ...(b.categories
                  ? [
                      {
                        label:
                          b.categories.section === "restaurants"
                            ? "Restaurants"
                            : b.categories.section === "shopping"
                              ? "Shopping"
                              : "Directory",
                        href: `/${b.categories.section}/`,
                      },
                      { label: b.categories.name.replace(" in Katy, Texas", ""), href: b.categories.path },
                    ]
                  : []),
                { label: b.name, href: `/business/${b.slug}/` },
              ]}
            />
            <div className="mt-4 flex items-center gap-4 sm:gap-5 lg:mt-auto lg:pt-5">
              {(b.logo_url || !b.cover_url) && (
                <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-secondary text-primary sm:size-20">
                  {b.logo_url ? (
                    <Pic src={b.logo_url} alt="" sizes="80px" className="bg-white object-contain p-1" />
                  ) : (
                    <Icon name={b.categories?.icon ?? "Store"} className="size-8 sm:size-9" />
                  )}
                </span>
              )}
              <h1 className="min-w-0 text-3xl font-extrabold break-words sm:text-[2.6rem] sm:leading-[1.1]">
                {b.name}
              </h1>
            </div>
            <p className="mt-3 max-w-[62ch] text-lg leading-7 text-[#45433F]">{b.summary ?? auto(b)}</p>
            <div className="mt-3 flex min-h-7 flex-wrap items-center gap-x-5 gap-y-1">
              {b.opening_status === "coming_soon" ? (
                <span className="font-bold text-[#8A5300]">Opening {b.opened_on ? fmtDate(b.opened_on) : "soon"}</span>
              ) : b.opening_status === "temporarily_closed" ? (
                <span className="font-bold text-[#B3261E]">Temporarily closed</span>
              ) : (
                h.length > 0 && <OpenBadge hours={slots(h, today, addDays(today, -1))} />
              )}
              <Stars avg={b.rating_avg} count={b.rating_count} />
            </div>
            {badges.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2" aria-label="Badges">
                {badges.map((a) => (
                  <li key={a.k}>
                    <Link
                      href="/badge/#awards"
                      prefetch={false}
                      title={a.rule}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#F1C9C5] bg-[#FDF1EF] py-1 pr-3.5 pl-2.5 text-sm font-semibold text-deep hover:border-primary"
                    >
                      <Icon name={a.icon} className="size-4.5" />
                      {a.l}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              {b.phone && (
                <a className="btn btn-primary" href={telHref(b.phone)} {...T("phone_click")}>
                  <Phone className="size-4" aria-hidden />
                  {b.phone}
                </a>
              )}
              {book && (
                <a className="btn btn-teal" href={book} rel="noopener nofollow" target="_blank" {...T("booking_click")}>
                  <CalendarCheck className="size-4" aria-hidden />
                  Book
                </a>
              )}
              {l?.latitude && (
                <a
                  className="btn btn-outline"
                  href={directions(l, b.name)}
                  rel="noopener"
                  target="_blank"
                  {...T("directions_click", l.label ?? l.address ?? undefined)}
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
                  {...T("website_click")}
                >
                  <ExternalLink className="size-4" aria-hidden />
                  Website
                </a>
              )}
              <FavoriteButton type={t} id={b.id} name={b.name} />
              <ShareButton title={b.name} id={b.id} type={t} />
            </div>
          </div>
          {b.cover_url && (
            <figure className="order-first lg:order-none">
              <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-muted">
                <Pic
                  src={b.cover_url}
                  alt={b.cover_alt || b.name}
                  priority
                  sizes="(max-width:1024px) 100vw, 544px"
                  className="object-cover"
                />
              </div>
              {b.image_credit && (
                <figcaption className="mt-1.5 text-xs text-muted-foreground">{b.image_credit}</figcaption>
              )}
            </figure>
          )}
        </div>
      </div>
      <div className="wrap grid items-start gap-x-12 gap-y-10 pt-8 lg:grid-cols-[1fr_22rem] lg:pt-10">
        <div className="min-w-0">
          {!b.cover_url && <GooglePhoto id={b.id} name={b.name} />}
          {b.description && (
            <section className="mb-10">
              <h2 className="text-2xl font-bold">About</h2>
              <LinkedText
                path={`/business/${b.slug}/`}
                className="mt-3 max-w-[68ch] leading-7 whitespace-pre-line"
                text={b.description}
              />
            </section>
          )}
          {b.business_services.length > 0 && (
            <section className="mb-10">
              <h2 className="text-2xl font-bold">Products and services</h2>
              <ul className="panel mt-4 divide-y divide-border">
                {b.business_services.map((s) => (
                  <li key={s.id} className="flex justify-between gap-6 px-5 py-3.5">
                    <div>
                      <p className="font-semibold text-navy">{s.name}</p>
                      {s.description && <p className="text-sm">{s.description}</p>}
                    </div>
                    {s.price && <p className="shrink-0 font-semibold">{s.price}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {b.business_images.length > 0 && (
            <section className="mb-10">
              <h2 className="text-2xl font-bold">Photos</h2>
              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {b.business_images.map((i) => (
                  <li key={i.id}>
                    <a href={i.url} className="relative block aspect-[4/3] overflow-hidden rounded-lg">
                      <Pic
                        src={i.url}
                        alt={i.alt || `${b.name} photo`}
                        sizes="(max-width:640px) 50vw, 270px"
                        className="object-cover"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {l?.latitude && (
            <section>
              <h2 className="text-2xl font-bold">{b.business_locations.length > 1 ? "Locations" : "Location"}</h2>
              <MapSlot name={b.name}>
                <MapView
                  className="mt-4 h-[340px]"
                  points={b.business_locations
                    .filter((x) => x.latitude)
                    .map((x) => ({
                      n: x.label ?? b.name,
                      y: x.latitude!,
                      x: x.longitude!,
                      a: x.address,
                      i: b.categories?.icon,
                      g:
                        t === "restaurant"
                          ? "Restaurants"
                          : b.categories?.section === "shopping"
                            ? "Shopping"
                            : "Services",
                    }))}
                />
              </MapSlot>
              {b.business_locations.length > 1 && (
                <ul className="panel mt-4 divide-y divide-border">
                  {b.business_locations.map((x) => (
                    <li key={x.id} className="flex flex-wrap justify-between gap-3 px-5 py-3.5">
                      <span>
                        {x.label && <strong className="block text-navy">{x.label}</strong>}
                        {full(x)}
                        {x.phone && `, ${x.phone}`}
                      </span>
                      <a
                        className="font-semibold text-primary underline"
                        href={directions(x, b.name)}
                        rel="noopener"
                        target="_blank"
                        {...T("directions_click", x.label ?? x.address ?? undefined)}
                      >
                        Directions
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
          <section className="mt-12" id="reviews">
            <h2 className="text-2xl font-bold">Reviews</h2>
            {b.reviews.length ? (
              <ul className="mt-4 space-y-4">
                {b.reviews.map((r) => {
                  const y = Array.isArray(r.review_replies) ? r.review_replies[0] : r.review_replies;
                  return (
                    <li key={r.id} className="panel p-5">
                      <p className="flex flex-wrap items-center gap-x-3">
                        <strong className="text-navy">{r.author_name}</strong>
                        <span role="img" aria-label={`${r.rating} out of 5 stars`} className="text-[#B45309]">
                          {"★".repeat(r.rating)}
                          <span className="text-[#CFC8BC]">{"★".repeat(5 - r.rating)}</span>
                        </span>
                        <span className="text-sm text-muted-foreground">{fmtDate(r.created_at)}</span>
                      </p>
                      {r.title && <p className="mt-2 font-semibold text-navy">{r.title}</p>}
                      <p className="mt-1 leading-7 whitespace-pre-line">{r.body}</p>
                      {y && (
                        <div className="mt-3 border-l-4 border-teal pl-4">
                          <p className="text-sm font-semibold text-navy">Reply from {b.name}</p>
                          <p className="text-sm leading-6">{y.body}</p>
                        </div>
                      )}
                      <ReportReview id={r.id} />
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-2 mb-4">No reviews yet.</p>
            )}
            <div className="mt-5">
              <ReviewForm id={b.id} name={b.name} />
            </div>
          </section>
          <LinkedFaqs path={`/business/${b.slug}/`} items={b.faqs} />
        </div>
        <aside className="order-first space-y-5 lg:sticky lg:top-32 lg:order-none">
          <section className="panel overflow-hidden">
            <h2 className="bg-navy px-5 py-3.5 text-base font-bold !text-white">Hours and contact</h2>
            <ul className="divide-y divide-border border-b border-border text-[0.9375rem]">
              {b.phone && (
                <li>
                  <a
                    href={telHref(b.phone)}
                    className="flex items-center gap-3 px-5 py-3 font-semibold text-navy hover:bg-muted"
                    {...T("phone_click")}
                  >
                    <Phone className="size-4 shrink-0 text-primary" aria-hidden />
                    {b.phone}
                  </a>
                </li>
              )}
              {l && (
                <li>
                  <a
                    href={directions(l, b.name)}
                    target="_blank"
                    rel="noopener"
                    className="flex items-start gap-3 px-5 py-3 hover:bg-muted"
                    {...T("directions_click")}
                  >
                    <MapPin className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
                    {full(l)}
                  </a>
                </li>
              )}
              {web && (
                <li>
                  <a
                    href={web}
                    rel="noopener nofollow"
                    target="_blank"
                    className="flex items-center gap-3 px-5 py-3 hover:bg-muted"
                    {...T("website_click")}
                  >
                    <Globe className="size-4 shrink-0 text-primary" aria-hidden />
                    <span className="truncate">{host(web)}</span>
                  </a>
                </li>
              )}
            </ul>
            <div className="p-5">
              {h.some((x) => x.day != null) ? (
                <table className="-mx-2.5 w-[calc(100%+1.25rem)] border-separate border-spacing-0 text-sm">
                  <tbody>
                    {week(h).map((d) => (
                      <tr
                        key={d.d}
                        className={
                          d.d === new Date(today + "T12:00:00Z").getUTCDay()
                            ? "font-bold text-navy [&>*]:bg-secondary [&>td]:rounded-r-md [&>th]:rounded-l-md"
                            : ""
                        }
                      >
                        <th scope="row" className="px-2.5 py-1.5 text-left font-[inherit]">
                          {d.day}
                        </th>
                        <td className="px-2.5 py-1.5 text-right">{label(d.h)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-sm leading-6">
                  <p className="font-semibold">We do not have confirmed hours for this place.</p>
                  {usualHours(b.categories) && (
                    <p className="mt-2 rounded-lg bg-muted p-3">
                      <span className="font-semibold">General guide: </span>
                      {usualHours(b.categories)}
                    </p>
                  )}
                  <p className="mt-2">
                    {b.phone ? `Call ${b.phone} to confirm before you visit.` : "Check before you visit."}
                  </p>
                  {!b.claimed && (
                    <Link
                      className="btn btn-outline mt-3 w-full"
                      prefetch={false}
                      href={`/dashboard/claim/?business=${b.id}`}
                    >
                      Your business? Add your hours free
                    </Link>
                  )}
                </div>
              )}
              {h.filter((x) => x.date && x.date >= today).length > 0 && (
                <>
                  <h3 className="mt-4 text-sm font-bold">Holiday hours</h3>
                  <ul className="mt-1 text-sm">
                    {h
                      .filter((x) => x.date && x.date >= today)
                      .map((x) => (
                        <li key={x.date} className="flex justify-between py-1">
                          <span>
                            {fmtDate(x.date)}
                            {x.note && ` (${x.note})`}
                          </span>
                          <span>{label([x])}</span>
                        </li>
                      ))}
                  </ul>
                </>
              )}
            </div>
          </section>
          {(facts.length > 0 || b.email || soc.length > 0 || b.claimed || b.business_categories.length > 1) && (
            <section className="panel p-5">
              <h2 className="text-lg font-bold">Details</h2>
              <dl className="mt-3 space-y-2 text-sm">
                {facts.map(([k, v]) => (
                  <div key={k}>
                    <dt className="inline text-muted-foreground">{k}: </dt>
                    <dd className="inline font-medium">{v}</dd>
                  </div>
                ))}
                {b.email && (
                  <div>
                    <dt className="inline text-muted-foreground">Email: </dt>
                    <dd className="inline">
                      <a className="text-primary underline" href={`mailto:${b.email}`} {...T("email_click")}>
                        {b.email}
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
              {b.business_categories.length > 1 && (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {b.business_categories.map(
                    (c) =>
                      c.categories && (
                        <li key={c.categories.path}>
                          <Link className="chip" href={c.categories.path}>
                            {c.categories.name.replace(" in Katy, Texas", "")}
                          </Link>
                        </li>
                      ),
                  )}
                </ul>
              )}
              {soc.length > 0 && (
                <p className="mt-4 flex gap-4 text-sm">
                  {soc.map(([n, u]) => (
                    <a key={n} className="font-semibold text-primary underline" href={u!} rel="noopener nofollow">
                      {n}
                    </a>
                  ))}
                </p>
              )}
              {b.claimed && (
                <div className="mt-5">
                  <InquiryForm id={b.id} name={b.name} />
                </div>
              )}
            </section>
          )}
          {!b.claimed && (
            <section className="rounded-xl bg-accent p-5">
              <h2 className="font-bold">Is this your business?</h2>
              <p className="mt-1 text-sm">Claim it free to add photos, hours and services.</p>
              <Link className="btn btn-teal mt-3" prefetch={false} href={`/dashboard/claim/?business=${b.id}`}>
                Claim this business
              </Link>
            </section>
          )}
          <p className="text-sm text-muted-foreground">
            Updated {fmtDate(b.updated_at)}.{" "}
            {b.source_url && b.source?.startsWith("OpenStreetMap") ? (
              <>
                Basic details from{" "}
                <a className="underline" href={b.source_url} rel="noopener">
                  OpenStreetMap
                </a>
                {b.source.includes("Overture") && " and Overture Maps"}.{" "}
              </>
            ) : null}
            {b.source?.startsWith("Overture") && "Basic details from Overture Maps. "}
            {b.last_verified ? `Checked ${fmtDate(b.last_verified)}. ` : "Not yet verified by us. "}
            <Link
              className="underline"
              prefetch={false}
              href={`/report-a-problem/?page=${encodeURIComponent(`/business/${b.slug}/`)}`}
            >
              Report incorrect information
            </Link>
            .{" "}
            <Link className="underline" prefetch={false} rel="nofollow" href={`/badge/?business=${b.slug}`}>
              Get a badge for your website
            </Link>
          </p>
        </aside>
      </div>
      <div className="wrap">
        {others.length > 0 && (
          <Section title={`Other ${b.name} locations`}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {others.slice(0, 9).map((x) => (
                <TileLink
                  key={x.slug}
                  href={`/business/${x.slug}/`}
                  icon={<Icon name={b.categories?.icon ?? "MapPin"} />}
                  title={x.name}
                  sub={x.address!}
                />
              ))}
            </div>
          </Section>
        )}
        {asks.length > 1 && (
          <section className="mt-12 max-w-3xl">
            <h2 className="text-2xl font-bold">Questions about {b.name}</h2>
            <dl className="mt-4 divide-y divide-border border-y border-border">
              {asks.map((x) => (
                <div key={x.q} className="py-4">
                  <dt className="font-bold text-navy">{x.q}</dt>
                  <dd className="mt-1 leading-7">{x.a}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        {near.length > 0 && (
          <Section title="Nearby">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {near.map((n) => (
                <TileLink
                  key={n.slug}
                  href={`/business/${n.slug}/`}
                  icon={<Icon name="MapPin" />}
                  title={n.name}
                  sub={`${n.category ?? "Business"}, ${n.miles} mi`}
                />
              ))}
            </div>
          </Section>
        )}
        {rel.length > 0 && b.categories && (
          <Section
            title={`More ${b.categories.name.replace(" in Katy, Texas", "")}`}
            href={b.categories.path}
            more={`All ${catName(b.categories)}`}
          >
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {rel.map((x) => (
                <ListingCard key={x.id} b={x} />
              ))}
            </div>
          </Section>
        )}
        <Related path={`/business/${b.slug}/`} zip={l?.zip_code} hood={l?.neighborhoods} cat={b.categories} />
      </div>
    </>
  );
}
