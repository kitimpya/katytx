"use server";
import { SB_URL } from "@/lib/env";
import { blockedHost } from "@/lib/cover-rows";
import { fetchImage } from "@/lib/fetch-image";
import { EXT, magic } from "@/lib/image-type";
import { businessPaths, refreshContent } from "@/lib/refresh";
import { getMe } from "@/lib/auth";
import { allow } from "@/lib/limit";
import { userDb } from "@/lib/supabase/server";
import type { Result } from "@/lib/validate";
/** Stores an image in the visitor's own folder. The file's real type is checked, not just its name. */
export async function uploadImage(f: FormData): Promise<{ url: string } | { error: string }> {
  const me = await getMe();
  if (!me || me.status !== "active") return { error: "Sign in again." };
  if (!(await allow("upload", 80, 3600))) return { error: "Too many uploads. Try again later." };
  const file = f.get("file");
  if (!(file instanceof File)) return { error: "Choose an image." };
  if (file.size > 5 * 1048576) return { error: "Use an image under 5 MB." };
  return store(me, new Uint8Array(await file.arrayBuffer()));
}
/** The same, for a picture that is already online. We keep a copy, so it does not vanish when the other site changes. */
export async function uploadImageLink(link: string): Promise<{ url: string } | { error: string }> {
  const me = await getMe();
  if (!me || me.status !== "active") return { error: "Sign in again." };
  let u: URL;
  try {
    u = new URL(String(link).trim().slice(0, 2000));
  } catch {
    return { error: "Paste the full address of the picture, starting with https://" };
  }
  const b = blockedHost(u.hostname);
  if (b)
    return {
      error: `${b === "google" ? "Google" : "Facebook and Instagram"} picture links stop working. Save the photo to your device and upload it here.`,
    };
  if (!(await allow("upload", 80, 3600))) return { error: "Too many uploads. Try again later." };
  try {
    return await store(me, await fetchImage(u.href));
  } catch {
    return { error: "We could not get a picture from that link. Try uploading it instead." };
  }
}
async function store(
  me: { id: string; roles: string[] },
  buf: Uint8Array,
): Promise<{ url: string } | { error: string }> {
  const type = magic(buf);
  if (!type) return { error: "Use a JPG, PNG, WebP or AVIF image." };
  const db = await userDb(),
    path = `${me.id}/${crypto.randomUUID()}.${EXT[type]}`,
    { error } = await db.storage.from("media").upload(path, buf, { contentType: type, cacheControl: "31536000" });
  if (error) return { error: "The upload did not finish. Try again." };
  const url = db.storage.from("media").getPublicUrl(path).data.publicUrl;
  if (me.roles.includes("admin"))
    await db.from("media").insert({ path, url, mime: type, bytes: buf.length, uploaded_by: me.id });
  return { url };
}
type Hr = {
  day: number | null;
  date: string | null;
  opens: string | null;
  closes: string | null;
  is_closed: boolean;
  note?: string | null;
};
type LocIn = {
  id?: string;
  label: string;
  address: string;
  city: string;
  zip_code: string;
  latitude: string;
  longitude: string;
  phone: string;
  is_primary: boolean;
};
/** Business sub-records. Row Level Security decides whether this person may change them. */
export async function saveHours(location: string, hours: Hr[]): Promise<Result> {
  if (hours.length > 60) return { ok: false, message: "Too many rows." };
  if (hours.some((h) => !h.is_closed && (!h.opens || !h.closes)))
    return { ok: false, message: "Fill in both times, or mark the day closed." };
  if (hours.some((h) => h.day == null && !h.date)) return { ok: false, message: "Choose a date for each holiday." };
  const db = await userDb(),
    { data: can } = await db.from("business_hours").select("id").eq("location_id", location);
  const rows = hours.map((h) => ({
    location_id: location,
    day: h.day,
    date: h.day == null ? h.date : null,
    opens: h.is_closed ? null : h.opens,
    closes: h.is_closed ? null : h.closes,
    is_closed: h.is_closed,
    note: h.note?.slice(0, 80) || null,
  }));
  if (rows.length) {
    const { error } = await db.from("business_hours").insert(rows);
    if (error) return { ok: false, message: "You cannot change these hours." };
  }
  if (can?.length) {
    const { error } = await db
      .from("business_hours")
      .delete()
      .in(
        "id",
        can.map((x) => x.id),
      );
    if (error) return { ok: false, message: error.message };
  }
  const { data: at } = await db.from("business_locations").select("business_id").eq("id", location).maybeSingle();
  refreshContent(...(at ? await businessPaths([at.business_id]) : []));
  return { ok: true };
}
export async function saveServices(
  biz: string,
  items: { name: string; description: string; price: string }[],
): Promise<Result> {
  const list = items.filter((x) => x.name.trim()).slice(0, 100),
    db = await userDb(),
    { data: old } = await db.from("business_services").select("id").eq("business_id", biz);
  if (list.length) {
    const { error } = await db.from("business_services").insert(
      list.map((x, i) => ({
        business_id: biz,
        name: x.name.trim().slice(0, 160),
        description: x.description.trim().slice(0, 500) || null,
        price: x.price.trim().slice(0, 60) || null,
        sort: i,
      })),
    );
    if (error) return { ok: false, message: "You cannot change this listing." };
  }
  if (old?.length)
    await db
      .from("business_services")
      .delete()
      .in(
        "id",
        old.map((x) => x.id),
      );
  refreshContent(...(await businessPaths([biz])));
  return { ok: true };
}
export async function saveGallery(biz: string, items: { url: string; alt: string }[]): Promise<Result> {
  const own = `${SB_URL}/storage/v1/object/public/media/`;
  if (items.some((x) => !x.url.startsWith(own)))
    return { ok: false, message: "Upload photos here instead of linking to them." };
  const db = await userDb(),
    { data: old } = await db.from("business_images").select("id").eq("business_id", biz);
  if (items.length) {
    const { error } = await db
      .from("business_images")
      .insert(
        items.slice(0, 30).map((x, i) => ({ business_id: biz, url: x.url, alt: x.alt.slice(0, 200) || null, sort: i })),
      );
    if (error) return { ok: false, message: "You cannot change this listing." };
  }
  if (old?.length)
    await db
      .from("business_images")
      .delete()
      .in(
        "id",
        old.map((x) => x.id),
      );
  refreshContent(...(await businessPaths([biz])));
  return { ok: true };
}
export async function saveLocations(biz: string, items: LocIn[]): Promise<Result> {
  const me = await getMe();
  if (!me?.roles.includes("admin")) return { ok: false, message: "Address changes need approval." };
  if (!items.length) return { ok: false, message: "Keep at least one location." };
  if (items.filter((x) => x.is_primary).length !== 1)
    return { ok: false, message: "Mark one location as the main one." };
  const db = await userDb(),
    { data: old } = await db.from("business_locations").select("id").eq("business_id", biz),
    keep = items.map((x) => x.id).filter(Boolean);
  const gone = (old ?? []).filter((x) => !keep.includes(x.id)).map((x) => x.id);
  if (gone.length) await db.from("business_locations").delete().in("id", gone);
  await db.from("business_locations").update({ is_primary: false }).eq("business_id", biz);
  for (const x of items) {
    const lat = x.latitude === "" ? null : Number(x.latitude),
      lng = x.longitude === "" ? null : Number(x.longitude);
    if ((lat != null && !Number.isFinite(lat)) || (lng != null && !Number.isFinite(lng)))
      return { ok: false, message: "Latitude and longitude must be numbers." };
    const row = {
      business_id: biz,
      label: x.label || null,
      address: x.address || null,
      city: x.city || "Katy",
      zip_code: /^\d{5}$/.test(x.zip_code) ? x.zip_code : null,
      latitude: lat,
      longitude: lng,
      phone: x.phone || null,
      is_primary: x.is_primary,
      county: null,
      neighborhood_id: null,
    };
    const { error } = x.id
      ? await db.from("business_locations").update(row).eq("id", x.id)
      : await db.from("business_locations").insert(row);
    if (error) return { ok: false, message: error.message };
  }
  refreshContent(...(await businessPaths([biz])));
  return { ok: true };
}
export async function saveCategories(biz: string, ids: string[]): Promise<Result> {
  const me = await getMe();
  if (!me?.roles.includes("admin")) return { ok: false, message: "Category changes need approval." };
  const db = await userDb(),
    { data: b } = await db.from("businesses").select("primary_category_id").eq("id", biz).maybeSingle(),
    all = [...new Set([...ids, b?.primary_category_id].filter(Boolean))];
  await db.from("business_categories").delete().eq("business_id", biz);
  const { error } = await db.from("business_categories").insert(all.map((c) => ({ business_id: biz, category_id: c })));
  refreshContent(...(await businessPaths([biz])));
  return error ? { ok: false, message: error.message } : { ok: true };
}
export async function markNotifications(ids?: string[]): Promise<void> {
  const db = await userDb(),
    q = db.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
  await (ids ? q.in("id", ids) : q);
}
