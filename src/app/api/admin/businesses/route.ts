import { toCsv } from "@/lib/admin/import";
import { getMe } from "@/lib/auth";
import { held, type Held } from "@/lib/badges";
import { SITE } from "@/lib/env";
import { katyToday } from "@/lib/format";
import { userDb } from "@/lib/supabase/server";
type Hour = { day: number | null; opens: string; closes: string; is_closed: boolean };
type Loc = Record<"address" | "city" | "zip_code" | "county", string | null> & {
  is_primary: boolean;
  latitude: number | null;
  longitude: number | null;
  neighborhoods: { name: string } | null;
  business_hours: Hour[];
};
type Row = Record<string, unknown> & {
  name: string;
  slug: string;
  price_range: number | null;
  verified: boolean;
  featured: boolean;
  claimed: boolean;
  categories: { name: string; section: string } | null;
  business_categories: { categories: { name: string } | null }[];
  business_locations: Loc[];
  business_services: { name: string }[];
  business_badges: Held[];
};
const D = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  yes = (v: boolean) => (v ? "Yes" : "No"),
  loc = (b: Row) => b.business_locations.find((l) => l.is_primary) ?? b.business_locations[0],
  day = katyToday;
const COLS: [string, (b: Row) => unknown][] = [
  ["Name", (b) => b.name],
  ["Status", (b) => b.status],
  ["Main category", (b) => b.categories?.name],
  [
    "All categories",
    (b) =>
      b.business_categories
        .map((c) => c.categories?.name)
        .filter(Boolean)
        .join("; "),
  ],
  ["Phone", (b) => b.phone],
  ["Email", (b) => b.email],
  ["Website", (b) => b.website],
  ["Facebook", (b) => b.facebook],
  ["Instagram", (b) => b.instagram],
  ["Address", (b) => loc(b)?.address],
  ["City", (b) => loc(b)?.city],
  ["State", () => "TX"],
  ["ZIP code", (b) => loc(b)?.zip_code],
  ["County", (b) => loc(b)?.county],
  ["Neighborhood", (b) => loc(b)?.neighborhoods?.name],
  ["Latitude", (b) => loc(b)?.latitude],
  ["Longitude", (b) => loc(b)?.longitude],
  [
    "Opening hours",
    (b) =>
      (loc(b)?.business_hours ?? [])
        .filter((h) => h.day != null)
        .sort((x, y) => x.day! - y.day!)
        .map((h) => `${D[h.day!]} ${h.is_closed ? "closed" : `${h.opens?.slice(0, 5)}-${h.closes?.slice(0, 5)}`}`)
        .join("; "),
  ],
  ["Price range", (b) => (b.price_range ? "$".repeat(b.price_range) : "")],
  ["Services", (b) => b.business_services.map((s) => s.name).join("; ")],
  ["Description", (b) => b.summary ?? b.description],
  ["Rating", (b) => b.rating_avg],
  ["Reviews", (b) => b.rating_count],
  ["Verified", (b) => yes(b.verified)],
  ["Claimed", (b) => yes(b.claimed)],
  ["Featured", (b) => yes(b.featured)],
  [
    "Badges",
    (b) =>
      held(b, day())
        .map((x) => x.l)
        .join("; "),
  ],
  ["Page", (b) => `${SITE}/business/${b.slug}/`],
  ["Source", (b) => b.source],
  ["Added", (b) => String(b.created_at).slice(0, 10)],
  ["Updated", (b) => String(b.updated_at).slice(0, 10)],
];
const SELECT = (inner: boolean) =>
  `name,slug,status,phone,email,website,facebook,instagram,price_range,summary,description,rating_avg,rating_count,verified,claimed,featured,source,created_at,updated_at,categories!businesses_primary_category_id_fkey${inner ? "!inner" : ""}(name,section),business_categories(categories(name)),business_locations(address,city,zip_code,county,latitude,longitude,is_primary,neighborhoods(name),business_hours(day,opens,closes,is_closed)),business_services(name)`;
/** Administrators only. Row Level Security applies too, because this reads as the signed-in person. */
export async function GET(req: Request) {
  const me = await getMe();
  if (!me?.roles.includes("admin") || me.status !== "active")
    return new Response("Administrator access required", { status: 403 });
  const p = new URL(req.url).searchParams,
    db = await userDb(),
    get = (k: string, ok: RegExp) => (ok.test(p.get(k) ?? "") ? p.get(k)! : ""),
    status = get("status", /^(published|pending|draft|archived|rejected)$/),
    section = get("section", /^(restaurants|shopping|directory)$/),
    category = get("category", /^[0-9a-f-]{36}$/),
    has = get("has", /^(phone|email|website|no_website)$/),
    STEP = 500;
  // Left out while the database has no badges table.
  let badges = ",business_badges(badge,expires_on)";
  const page = (i: number, count = false) => {
    let q = db.from("businesses").select(SELECT(Boolean(section)) + badges, count ? { count: "exact" } : undefined);
    if (status) q = q.eq("status", status);
    if (section) q = q.eq("categories.section", section);
    if (category) q = q.eq("primary_category_id", category);
    if (has === "no_website") q = q.is("website", null);
    else if (has) q = q.not(has, "is", null);
    return q
      .order("name")
      .order("id")
      .range(i * STEP, i * STEP + STEP - 1);
  };
  let first = await page(0, true);
  if (first.error?.code === "PGRST200") {
    badges = "";
    first = await page(0, true);
  }
  const rest = await Promise.all(
      Array.from({ length: Math.max(0, Math.ceil((first.count ?? 0) / STEP) - 1) }, (_, i) => page(i + 1)),
    ),
    bad = [first, ...rest].find((r) => r.error);
  if (bad) return new Response("The download did not finish: " + bad.error!.message, { status: 500 });
  const rows = [first, ...rest].flatMap((r) => (r.data ?? []) as unknown as Row[]);
  return new Response(
    toCsv(
      COLS.map(([n]) => n),
      rows.map((b) => COLS.map(([, f]) => f(b))),
    ),
    {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="explore-katy-businesses-${day()}.csv"`,
        "Cache-Control": "no-store",
      },
    },
  );
}
