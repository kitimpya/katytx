import Image from "next/image";
import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import { fmtDate, fmtTime } from "@/lib/format";
import type { Article, Attraction, EventRow, Hood, Listing, School } from "@/lib/types";
import { Stars, Verified } from "./bits";
import { Icon, KIND_ICON, KIND_LABEL } from "./icon";
import { FavoriteButton } from "./actions";
const place = (a?: string | null, zip?: string | null) =>
  [a, `Katy, TX ${zip ?? ""}`.trim()].filter(Boolean).join(", ");
const itemType = (s: string | null) => (s === "restaurants" ? "restaurant" : "business");
export function ListingCard({ b, list }: { b: Listing; list?: boolean }) {
  return (
    <article className={`panel relative flex gap-4 p-4 transition-colors hover:border-primary ${list ? "sm:p-5" : ""}`}>
      <span className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-secondary text-primary">
        {b.logo_url || b.cover_url ? (
          <Image src={(b.logo_url || b.cover_url)!} alt="" fill sizes="56px" className="object-cover" />
        ) : (
          <Icon name={b.category_icon} className="size-6" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="pr-9 leading-snug font-bold text-navy">
          <Link href={`/business/${b.slug}/`} className="after:absolute after:inset-0 after:rounded-xl">
            {b.name}
          </Link>
        </h3>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {b.category}
          {b.price_range ? `, ${"$".repeat(b.price_range)}` : ""}
          {b.miles != null ? `, ${b.miles.toFixed(1)} mi away` : ""}
        </p>
        <p className="mt-1.5 flex items-start gap-1.5 text-sm">
          <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
          {place(b.address, b.zip_code)}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {b.open_now != null && (
            <span className={`font-semibold ${b.open_now ? "text-ok" : "text-muted-foreground"}`}>
              {b.open_now ? "Open now" : "Closed now"}
            </span>
          )}
          {b.opening_status === "coming_soon" && <span className="font-semibold text-[#8A5300]">Coming soon</span>}
          {b.opening_status === "newly_opened" && <span className="font-semibold text-ok">Newly opened</span>}
          <Stars avg={b.rating_avg} count={b.rating_count} />
          {b.verified && <Verified />}
          {list && b.phone && <span>{b.phone}</span>}
        </div>
        {list && b.summary && <p className="mt-2 text-sm">{b.summary}</p>}
      </div>
      <FavoriteButton type={itemType(b.section)} id={b.id} name={b.name} compact />
    </article>
  );
}
/** An upright card for the homepage, four in a row on a wide screen. */
export function FeaturedCard({ b }: { b: Listing }) {
  const pic = b.cover_url || b.logo_url;
  return (
    <article className="panel relative flex flex-col overflow-hidden transition-colors hover:border-primary">
      <div className="relative grid aspect-[16/10] place-items-center bg-[#FBEAE8] text-primary">
        {pic ? (
          <Image
            src={pic}
            alt={b.cover_alt ?? ""}
            fill
            sizes="(max-width:1024px) 50vw, 300px"
            className={b.cover_url ? "object-cover" : "object-contain p-5"}
          />
        ) : (
          <Icon name={b.category_icon} className="size-12" />
        )}
        {b.featured && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-navy px-2.5 py-1 text-xs font-bold text-white">
            <Icon name="Star" className="size-3.5" />
            Featured
          </span>
        )}
      </div>
      <div className="flex-1 p-3.5 sm:p-4">
        <h3 className="leading-snug font-bold break-words text-navy">
          <Link href={`/business/${b.slug}/`} className="after:absolute after:inset-0">
            {b.name}
          </Link>
        </h3>
        <p className="mt-0.5 text-sm text-muted-foreground">{b.category}</p>
        <p className="mt-1.5 text-sm leading-5">{place(b.address, b.zip_code)}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm empty:hidden">
          {b.rating_count > 0 && <Stars avg={b.rating_avg} count={b.rating_count} />}
          {b.verified && <Verified />}
        </div>
      </div>
      <FavoriteButton type={itemType(b.section)} id={b.id} name={b.name} compact />
    </article>
  );
}
export function AttractionCard({ a }: { a: Attraction }) {
  const k = a.kinds[0];
  return (
    <article className="panel relative flex flex-col overflow-hidden transition-colors hover:border-primary">
      {a.image_url ? (
        <div className="relative aspect-[16/9]">
          <Image
            src={a.image_url}
            alt={a.image_alt || a.name}
            fill
            sizes="(max-width:640px) 100vw, 400px"
            className="object-cover"
          />
        </div>
      ) : null}
      <div className="flex flex-1 gap-4 p-4">
        {!a.image_url && (
          <span className="grid size-14 shrink-0 place-items-center rounded-lg bg-accent text-teal-dark">
            <Icon name={KIND_ICON[k] ?? "FerrisWheel"} className="size-6" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="pr-9 leading-snug font-bold">
            <Link href={`/attractions/${a.slug}/`} className="after:absolute after:inset-0">
              {a.name}
            </Link>
          </h3>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {KIND_LABEL[k] ?? "Attraction"}
            {a.price_info ? `, ${a.price_info.toLowerCase()}` : ""}
          </p>
          {a.summary && <p className="mt-1.5 text-sm leading-6">{a.summary}</p>}
          <p className="mt-1.5 flex items-start gap-1.5 text-sm">
            <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            {place(a.address, a.zip_code)}
          </p>
        </div>
      </div>
      <FavoriteButton type="attraction" id={a.id} name={a.name} compact />
    </article>
  );
}
export function EventCard({ e, at }: { e: EventRow; at?: string }) {
  const s = at ?? e.event_occurrences[0]?.starts_at;
  return (
    <article className="panel relative flex gap-4 p-4 transition-colors hover:border-primary">
      {s && (
        <span className="flex size-16 shrink-0 flex-col items-center justify-center rounded-lg bg-navy text-white">
          <span className="text-xs font-semibold">{fmtDate(s, { month: "short" })}</span>
          <span className="text-2xl leading-none font-extrabold">{fmtDate(s, { day: "numeric" })}</span>
        </span>
      )}
      <div className="min-w-0 flex-1">
        <h3 className="pr-9 leading-snug font-bold">
          <Link href={`/events/${e.slug}/`} className="after:absolute after:inset-0">
            {e.title}
          </Link>
        </h3>
        {s && (
          <p className="mt-1 flex items-center gap-1.5 text-sm">
            <CalendarDays className="size-4 text-muted-foreground" aria-hidden />
            <time dateTime={s}>
              {fmtDate(s, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}, {fmtTime(s)}
            </time>
          </p>
        )}
        {(e.venue || e.address) && (
          <p className="mt-1 flex items-start gap-1.5 text-sm">
            <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            {[e.venue, e.address].filter(Boolean).join(", ")}
          </p>
        )}
        <p className="mt-1 text-sm text-muted-foreground">{e.is_free ? "Free" : e.price_info}</p>
      </div>
      <FavoriteButton type="event" id={e.id} name={e.title} compact />
    </article>
  );
}
export function HoodCard({ h }: { h: Hood }) {
  return (
    <article className="panel relative overflow-hidden transition-colors hover:border-primary">
      {h.image_url && (
        <div className="relative aspect-[16/9]">
          <Image
            src={h.image_url}
            alt={h.image_alt || h.name}
            fill
            sizes="(max-width:640px) 100vw, 400px"
            className="object-cover"
          />
        </div>
      )}
      <div className="p-5">
        <h3 className="text-lg font-bold">
          <Link href={`/neighborhoods/${h.slug}/`} className="after:absolute after:inset-0">
            {h.name}
          </Link>
        </h3>
        <p className="mt-1.5 text-sm leading-6">{h.summary}</p>
        <p className="mt-3 text-sm text-muted-foreground">
          {h.zip_code}, {h.county}
          {h.in_city_limits ? ". Inside Katy city limits" : ". Outside city limits"}
        </p>
      </div>
    </article>
  );
}
export function SchoolRow({ s }: { s: School }) {
  return (
    <li className="relative flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 py-4 hover:bg-muted/60">
      <div>
        <h3 className="font-bold">
          <Link href={`/schools/${s.slug}/`} className="after:absolute after:inset-0">
            {s.name}
          </Link>
        </h3>
        <p className="text-sm text-muted-foreground">{[s.address, s.city, s.zip_code].filter(Boolean).join(", ")}</p>
      </div>
      <p className="text-sm">
        {s.grades ? `Grades ${s.grades}` : ""}
        {s.district ? `, ${s.district}` : ""}
      </p>
    </li>
  );
}
export function ArticleCard({ a }: { a: Article }) {
  return (
    <article className="panel relative overflow-hidden transition-colors hover:border-primary">
      {a.image_url && (
        <div className="relative aspect-[16/9]">
          <Image
            src={a.image_url}
            alt={a.image_alt || ""}
            fill
            sizes="(max-width:640px) 100vw, 400px"
            className="object-cover"
          />
        </div>
      )}
      <div className="p-5">
        {a.category && <p className="text-sm font-semibold text-teal-dark">{a.category}</p>}
        <h3 className="mt-1 text-lg leading-snug font-bold">
          <Link href={`/guides/${a.slug}/`} className="after:absolute after:inset-0">
            {a.title}
          </Link>
        </h3>
        <p className="mt-2 text-sm leading-6">{a.excerpt}</p>
      </div>
    </article>
  );
}
