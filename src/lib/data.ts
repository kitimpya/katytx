import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { DB_CONNECTED } from "./env";
import { katyToday } from "./format";
import { publicDb } from "./supabase/public";
import type * as T from "./types";
/** All public reads share the "content" tag; saving anything in a dashboard refreshes them. Pages also refresh hourly. */
function cached<A extends unknown[], R>(key: string, fn: (...a: A) => Promise<R>, empty: R, revalidate = 3600) {
  const c = unstable_cache(fn, [key], { tags: ["content"], revalidate });
  return cache(async (...a: A): Promise<R> => (DB_CONNECTED ? c(...a) : empty));
}
const ok = <X>(r: { data: unknown; error: { message: string } | null }, fallback: X): X => {
  if (r.error) throw new Error(r.error.message);
  return (r.data ?? fallback) as X;
};
const db = publicDb;
const DEFAULTS: T.Settings = {
  site: {
    name: "Explore Katy TX",
    tagline: "Your local guide to Greater Katy, Texas",
    contact_email: "",
    phone: "",
    logo_url: "",
    favicon_url: "",
  },
  home: {
    hero_title: "Explore Katy, Texas",
    hero_text: "",
    hero_image: "",
    hero_credit: "",
    featured_businesses: [],
    featured_articles: [],
  },
  social: {},
  nav: { items: null },
  footer: { links: null },
  rules: {
    review_approval: true,
    registration_open: true,
    business_submissions_open: true,
    event_submissions_open: true,
  },
};
export const getSettings = cached(
  "settings",
  async () => {
    const rows = ok<{ key: string; value: object }[]>(await db().from("website_settings").select("key,value"), []);
    const s = structuredClone(DEFAULTS) as Record<string, object>;
    for (const r of rows) s[r.key] = { ...s[r.key], ...r.value };
    return s as unknown as T.Settings;
  },
  DEFAULTS,
);
export const getPage = cached(
  "page",
  async (path: string) => ok<T.Page | null>(await db().from("pages").select("*").eq("path", path).maybeSingle(), null),
  null,
);
export const getPages = cached(
  "pages-2",
  async () =>
    ok<Pick<T.Page, "path" | "h1" | "meta_description" | "template" | "noindex" | "updated_at" | "config">[]>(
      await db().from("pages").select("path,h1,meta_description,template,noindex,updated_at,config").order("path"),
      [],
    ),
  [],
);
/** The text of guides and pages, to find which of them talk about a place. */
export const getBodies = cached(
  "bodies",
  async () => {
    const [p, a] = await Promise.all([
      db()
        .from("pages")
        .select("path,h1,body_html")
        .eq("noindex", false)
        .neq("template", "legal")
        .not("body_html", "is", null),
      db().from("articles").select("slug,title,body_html").order("published_at", { ascending: false }).limit(300),
    ]);
    return [
      ...ok<{ slug: string; title: string; body_html: string | null }[]>(a, []).map((x) => ({
        path: `/guides/${x.slug}/`,
        title: x.title,
        html: x.body_html ?? "",
      })),
      ...ok<{ path: string; h1: string; body_html: string }[]>(p, []).map((x) => ({
        path: x.path,
        title: x.h1,
        html: x.body_html,
      })),
    ];
  },
  [] as { path: string; title: string; html: string }[],
);
export const getCategory = cached(
  "category",
  async (path: string) =>
    ok<T.Category | null>(await db().from("categories").select("*").eq("path", path).maybeSingle(), null),
  null,
);
export const getCounts = cached("counts", async () => ok<T.CatCount[]>(await db().rpc("category_counts"), []), []);
/** How many businesses are live on the site. */
export const getTotal = cached(
  "total",
  async () =>
    (await db().from("businesses").select("id", { count: "exact", head: true }).eq("status", "published")).count ?? 0,
  0,
);
export type SearchArgs = Partial<{
  q: string;
  cat: string;
  sect: string;
  zip: string;
  hood: string;
  lat: number;
  lng: number;
  radius_mi: number;
  open_now: boolean;
  price: number[];
  min_rating: number;
  access: string[];
  opening: string[];
  sort: string;
  lim: number;
  off: number;
}>;
export const searchLive = async (a: SearchArgs) =>
  ok<{ total: number; rows: T.Listing[] }>(await db().rpc("search_listings", a), { total: 0, rows: [] });
/** Cached lists leave out "open now", because a stored page could be out of date. Live searches include it. */
export const getListings = cached(
  "listings",
  async (a: SearchArgs) => {
    const d = await searchLive(a);
    return { total: d.total, rows: d.rows.map((r) => ({ ...r, open_now: null })) };
  },
  { total: 0, rows: [] },
);
/** The same list with complete listings first, for "nearby" and "more like this" blocks. */
export const getBestListings = async (a: SearchArgs, n: number) => {
  const d = await getListings({ ...a, lim: 40 });
  return {
    total: d.total,
    rows: [...d.rows.filter((r) => r.address || r.summary), ...d.rows.filter((r) => !r.address && !r.summary)].slice(
      0,
      n,
    ),
  };
};
const BUSINESS =
  "*,categories!businesses_primary_category_id_fkey(id,name,slug,path,section,icon),business_locations(*,neighborhoods(name,slug),business_hours(*)),business_categories(categories(name,path,slug)),business_images(id,url,alt,credit),business_services(id,name,description,price),reviews(id,author_name,rating,title,body,created_at,review_replies(body,created_at))";
export const getBusiness = cached(
  "business",
  async (slug: string) => {
    const read = (cols: string) =>
        db()
          .from("businesses")
          .select(cols)
          .eq("slug", slug)
          .order("sort", { referencedTable: "business_images" })
          .order("sort", { referencedTable: "business_services" })
          .order("created_at", { referencedTable: "reviews", ascending: false })
          .limit(50, { referencedTable: "reviews" })
          .maybeSingle(),
      r = await read(BUSINESS + ",business_badges(badge,expires_on)");
    // PGRST200: the database has no badges table yet.
    return ok<T.Business | null>(r.error?.code === "PGRST200" ? await read(BUSINESS) : r, null);
  },
  null,
);
export const getSlugs = cached(
  "slugs",
  async () => {
    const all: string[] = [];
    for (let i = 0; ; i += 1000) {
      const r = ok<{ slug: string }[]>(
        await db()
          .from("businesses")
          .select("slug")
          .eq("status", "published")
          .order("slug")
          .range(i, i + 999),
        [],
      );
      all.push(...r.map((x) => x.slug));
      if (r.length < 1000) return all;
    }
  },
  [] as string[],
);
export type Spot = {
  slug: string;
  name: string;
  category: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
};
const getSpots = cached(
  "spots",
  async () => {
    type Row = {
      slug: string;
      name: string;
      categories: { name: string } | null;
      business_locations: {
        address: string | null;
        latitude: number | null;
        longitude: number | null;
        is_primary: boolean;
      }[];
    };
    const all: Spot[] = [];
    for (let i = 0; ; i += 1000) {
      const rows = ok<Row[]>(
        await db()
          .from("businesses")
          .select(
            "slug,name,categories!businesses_primary_category_id_fkey(name),business_locations(address,latitude,longitude,is_primary)",
          )
          .eq("status", "published")
          .neq("opening_status", "closed")
          .order("slug")
          .range(i, i + 999),
        [],
      );
      for (const r of rows) {
        const l = r.business_locations.find((x) => x.is_primary) ?? r.business_locations[0];
        all.push({
          slug: r.slug,
          name: r.name,
          category: r.categories?.name ?? null,
          address: l?.address ?? null,
          lat: l?.latitude ?? null,
          lng: l?.longitude ?? null,
        });
      }
      if (rows.length < 1000) return all;
    }
  },
  [] as Spot[],
);
/** Kept in memory for a minute, so a visit by a search engine does not read the whole list for each page. */
let spots: { at: number; list: Promise<Spot[]> } | null = null;
const spotList = () => {
  if (!spots || Date.now() - spots.at > 60e3) {
    const list = getSpots();
    spots = { at: Date.now(), list };
    list.catch(() => (spots = null));
  }
  return spots.list;
};
export const milesBetween = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const r = Math.PI / 180,
    x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r),
    y = (b.lat - a.lat) * r;
  return Math.hypot(x, y) * 3958.8;
};
/** What is around one listing, and other places with the same name. One shared list answers this for every page. */
export async function getAround(slug: string, name: string, at: { lat: number; lng: number } | null) {
  const all = await spotList(),
    near = at
      ? all
          .filter((x) => x.slug !== slug && x.lat != null)
          .map((x) => ({ ...x, miles: milesBetween(at, { lat: x.lat!, lng: x.lng! }) }))
          .filter((x) => x.miles <= 3.1)
          .sort((a, b) => a.miles - b.miles)
          .slice(0, 24)
          // Listings with an address first: those are the ones people can find in Google.
          .sort((a, b) => Number(!a.address) - Number(!b.address) || a.miles - b.miles)
          .slice(0, 6)
          .map((x) => ({ ...x, miles: Math.round(x.miles * 10) / 10 }))
      : [];
  return { near, same: all.filter((x) => x.name === name && x.slug !== slug && x.address) };
}
export const getAttractions = cached(
  "attractions",
  async () =>
    ok<T.Attraction[]>(
      await db().from("attractions").select("*").order("featured", { ascending: false }).order("name").limit(1000),
      [],
    ),
  [],
);
export const getSchools = cached(
  "schools",
  async () => ok<T.School[]>(await db().from("schools").select("*").order("name").limit(1000), []),
  [],
);
export const getHoods = cached(
  "hoods",
  async () =>
    ok<T.Hood[]>(
      await db().from("neighborhoods").select("*").order("featured", { ascending: false }).order("name"),
      [],
    ),
  [],
);
export const getZips = cached(
  "zips",
  async () => ok<T.Zip[]>(await db().from("zip_codes").select("*").order("slug"), []),
  [],
);
export const getEvents = cached(
  "events",
  async () => {
    const ev = ok<T.EventRow[]>(
      await db().from("events").select("*,event_occurrences(id,starts_at,ends_at,all_day,cancelled)").limit(1000),
      [],
    );
    ev.forEach((e) => e.event_occurrences.sort((a, b) => a.starts_at.localeCompare(b.starts_at)));
    return ev.sort((a, b) =>
      (a.event_occurrences[0]?.starts_at ?? "9").localeCompare(b.event_occurrences[0]?.starts_at ?? "9"),
    );
  },
  [],
);
export const getArticles = cached(
  "articles",
  async () =>
    ok<T.Article[]>(await db().from("articles").select("*").order("published_at", { ascending: false }).limit(500), []),
  [],
);
export const getJobs = cached(
  "jobs",
  async () =>
    ok<T.Job[]>(
      await db()
        .from("jobs")
        .select("*")
        .gte("expires_at", katyToday())
        .order("posted_at", { ascending: false })
        .limit(500),
      [],
    ),
  [],
);
export const getEmployers = cached(
  "employers",
  async () =>
    ok<{ id: string; name: string; sector: string; careers_url: string; note: string | null }[]>(
      await db().from("employers").select("id,name,sector,careers_url,note").order("sort"),
      [],
    ),
  [],
);
export const getDeals = cached(
  "deals",
  async () =>
    ok<T.Deal[]>(
      await db()
        .from("deals")
        .select("*,businesses(name,slug,business_locations(address,is_primary))")
        .or(`ends_on.is.null,ends_on.gte.${katyToday()}`)
        .order("title"),
      [],
    ),
  [],
);
export const getBoundary = cached(
  "boundary",
  async (kind: string, ref: string | null) =>
    ok<GeoJSON.FeatureCollection>(await db().rpc("boundaries", { k: kind, r: ref }), {
      type: "FeatureCollection",
      features: [],
    }),
  { type: "FeatureCollection", features: [] } as GeoJSON.FeatureCollection,
);
export const getRedirect = cached(
  "redirect",
  async (path: string) =>
    ok<{ to_path: string } | null>(
      await db().from("redirects").select("to_path").eq("from_path", path).maybeSingle(),
      null,
    )?.to_path ?? null,
  null as string | null,
);
/** Eight cards for the homepage: the businesses an administrator featured, then the most complete other listings. */
export const getFeatured = cached(
  "featured",
  async () => {
    const { data } = await db()
        .from("business_badges")
        .select("business_id")
        .eq("badge", "featured")
        .lt("expires_on", katyToday()),
      ended = new Set((data ?? []).map((x) => x.business_id)),
      rows = (await searchLive({ sort: "best", lim: 100 })).rows.map((r) => ({
        ...r,
        open_now: null,
        featured: r.featured && !ended.has(r.id),
      })),
      out = rows.filter((r) => r.featured).slice(0, 8),
      seen = new Set(out.map((r) => r.category_slug));
    // One per category, so the row shows different kinds of places.
    for (const r of rows) {
      if (out.length >= 8) break;
      if (r.featured || seen.has(r.category_slug) || !r.address) continue;
      seen.add(r.category_slug);
      out.push(r);
    }
    return out;
  },
  [] as T.Listing[],
);
/** Listings with too little detail stay out of Google until someone completes them. */
export const hasSubstance = (b: {
  summary: string | null;
  description: string | null;
  business_locations: { address: string | null }[];
}) => Boolean(b.summary || b.description || b.business_locations.some((l) => l.address));
export const getBusinessIndex = cached(
  "biz-index-2",
  async () => {
    type Row = Parameters<typeof hasSubstance>[0] & { slug: string; updated_at: string; cover_url: string | null };
    const all: { slug: string; updated_at: string; cover_url: string | null }[] = [];
    for (let i = 0; ; i += 1000) {
      const rows = ok<Row[]>(
        await db()
          .from("businesses")
          .select("slug,updated_at,cover_url,summary,description,business_locations(address)")
          .eq("status", "published")
          .order("slug")
          .range(i, i + 999),
        [],
      );
      all.push(
        ...rows.filter(hasSubstance).map(({ slug, updated_at, cover_url }) => ({ slug, updated_at, cover_url })),
      );
      if (rows.length < 1000) return all;
    }
  },
  [],
);
export const upcoming = (e: T.EventRow, now = Date.now()) =>
  e.event_occurrences.filter(
    (o) => !o.cancelled && new Date(o.ends_at ?? o.starts_at).getTime() > now - (o.ends_at ? 0 : 6 * 3600e3),
  );
