import "server-only";
import { secretDb } from "./supabase/server";
const KEY = process.env.GOOGLE_PLACES_KEY ?? "",
  EMBED = process.env.GOOGLE_EMBED_KEY ?? "",
  API = process.env.GOOGLE_PLACES_URL || "https://places.googleapis.com/v1",
  /** Google gives 1,000 photos and 5,000 name searches free each month. We stop a little before. */
  FIND_CAP = 4500;
export const PHOTO_CAP = Math.max(0, Number(process.env.GOOGLE_PHOTOS_PER_MONTH || 950) || 0);
export const GOOGLE_PHOTOS = Boolean(KEY && process.env.SUPABASE_SECRET_KEY);
export const GOOGLE_MAP = Boolean(EMBED);
export type LivePhoto = { src: string; author: string; authorUrl: string; avatar: string; link: string; map: string };
const words = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(
      (w) => w && !["the", "of", "and", "at", "in", "katy", "tx", "texas", "llc", "inc", "co", "company"].includes(w),
    );
/** True when two names clearly mean the same business. */
export function sameName(a: string, b: string) {
  const x = new Set(words(a)),
    y = new Set(words(b));
  // The first word carries the name. The rest is often general, like "auto repair".
  if (!x.size || !y.size || !y.has([...x][0]) || !x.has([...y][0])) return false;
  const both = [...x].filter((w) => y.has(w)).length;
  return both / Math.min(x.size, y.size) >= 0.75 && both / Math.max(x.size, y.size) >= 0.4;
}
const https = (s: unknown) =>
  typeof s === "string" ? (/^https?:\/\//.test(s) ? s : s.startsWith("//") ? "https:" + s : "") : "";
async function ask(path: string, init: RequestInit & { fields?: string } = {}) {
  const { fields, ...o } = init,
    r = await fetch(API + path, {
      ...o,
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
      headers: {
        "X-Goog-Api-Key": KEY,
        "Content-Type": "application/json",
        ...(fields && { "X-Goog-FieldMask": fields }),
      },
    });
  return { status: r.status, data: r.ok ? await r.json() : null };
}
/** A fresh photo link from Google for one business, or null. Only the place ID is kept. */
export async function livePhoto(id: string): Promise<LivePhoto | null> {
  const db = secretDb();
  if (!KEY || !db || !PHOTO_CAP) return null;
  const [{ data: b }, { data: known }] = await Promise.all([
      db
        .from("businesses")
        .select("name,cover_url,business_locations(address,zip_code,latitude,longitude,is_primary)")
        .eq("id", id)
        .eq("status", "published")
        .maybeSingle(),
      db.from("business_places").select("place_id,checked_at").eq("business_id", id).maybeSingle(),
    ]),
    spend = async (k: string, cap: number) => (await db.rpc("google_use", { k, cap })).data === true;
  if (!b || b.cover_url) return null;
  let place = known?.place_id as string | null | undefined;
  if (!place) {
    if (known && Date.now() - Date.parse(known.checked_at) < 90 * 864e5) return null;
    const l = b.business_locations.find((x) => x.is_primary) ?? b.business_locations[0];
    if (!l?.latitude || !l.longitude || !(await spend("find", FIND_CAP))) return null;
    const near = 0.003,
      r = await ask("/places:searchText", {
        method: "POST",
        fields: "places.id,places.displayName",
        body: JSON.stringify({
          textQuery: [b.name, l.address, "Katy TX", l.zip_code].filter(Boolean).join(" "),
          pageSize: 5,
          locationRestriction: {
            rectangle: {
              low: { latitude: l.latitude - near, longitude: l.longitude - near },
              high: { latitude: l.latitude + near, longitude: l.longitude + near },
            },
          },
        }),
      });
    if (r.status !== 200) return null;
    const hit = (r.data.places ?? []).find((p: { displayName?: { text?: string } }) =>
      sameName(b.name, p.displayName?.text ?? ""),
    );
    place = hit?.id ?? null;
    await db.from("business_places").upsert({ business_id: id, place_id: place, checked_at: new Date().toISOString() });
    if (!place) return null;
  }
  const d = await ask(`/places/${encodeURIComponent(place)}`, { fields: "photos" });
  if (d.status === 404) await db.from("business_places").delete().eq("business_id", id);
  const p = d.data?.photos?.[0];
  if (!p || !/^places\/[\w-]+\/photos\/[\w-]+$/.test(p.name) || !(await spend("photo", PHOTO_CAP))) return null;
  const m = await ask(`/${p.name}/media?maxWidthPx=1200&skipHttpRedirect=true`),
    src = https(m.data?.photoUri);
  if (!src) return null;
  const a = p.authorAttributions?.[0] ?? {};
  return {
    src,
    author: String(a.displayName ?? "").slice(0, 120),
    authorUrl: https(a.uri),
    avatar: https(a.photoUri),
    link: https(p.googleMapsUri) || `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(place)}`,
    map: EMBED ? `https://www.google.com/maps/embed/v1/place?key=${EMBED}&q=place_id:${encodeURIComponent(place)}` : "",
  };
}
