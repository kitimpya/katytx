"use server";
import { after } from "next/server";
import { mailOut } from "@/lib/notify";
import { SB_URL } from "@/lib/env";
import { businessPaths, refreshContent } from "@/lib/refresh";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { cleanHtml } from "@/lib/admin/coerce";
import { slugify, katyToday, addDays } from "@/lib/format";
import { secretDb, userDb } from "@/lib/supabase/server";
import { emailOpt, issues, passwordSchema, phoneSchema, urlSchema, zipSchema, type Result } from "@/lib/validate";
import { z } from "zod";
type V = Record<string, unknown>;
/** Empty database fields arrive as null; the form rules expect empty text. */
const noNulls = (v: V): V =>
  Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x === null && !/^(logo|cover)_url$/.test(k) ? "" : x]));
const t = (n: number) =>
  z
    .string()
    .trim()
    .max(n)
    .optional()
    .transform((v) => v || null);
const err = (e: { message: string } | null): Result => (e ? { ok: false, message: e.message } : { ok: true });
export async function saveProfile(v: {
  full_name: string;
  avatar_url: string | null;
  prefs: Record<string, boolean>;
}): Promise<Result> {
  const me = await requireUser();
  if (v.full_name.trim().length < 2) return { ok: false, message: "Enter your name." };
  const { error } = await (
    await userDb()
  )
    .from("profiles")
    .update({
      full_name: v.full_name.trim().slice(0, 120),
      avatar_url: v.avatar_url,
      notification_prefs: { reviews: !!v.prefs.reviews, claims: !!v.prefs.claims, submissions: !!v.prefs.submissions },
    })
    .eq("id", me.id);
  return err(error);
}
export async function changePassword(p: string): Promise<Result> {
  await requireUser();
  const x = passwordSchema.safeParse(p);
  if (!x.success) return { ok: false, message: x.error.issues[0].message };
  const { error } = await (await userDb()).auth.updateUser({ password: p });
  return error
    ? {
        ok: false,
        message: error.code === "reauthentication_needed" ? "Sign in again, then change your password." : error.message,
      }
    : { ok: true };
}
export async function deleteAccount(confirm: string): Promise<Result> {
  const me = await requireUser();
  if (confirm !== me.email) return { ok: false, message: "Type your email address exactly to confirm." };
  const s = secretDb();
  if (!s) return { ok: false, message: "Account deletion is not connected yet. Contact us and we will delete it." };
  if (me.roles.includes("admin")) {
    const { count } = await s.from("user_roles").select("*", { count: "exact", head: true }).eq("role", "admin");
    if ((count ?? 0) < 2) return { ok: false, message: "You are the only administrator. Add another one first." };
  }
  for (const b of ["media", "claims"]) {
    const { data } = await s.storage.from(b).list(me.id, { limit: 1000 });
    if (data?.length && b === "claims") await s.storage.from(b).remove(data.map((f) => `${me.id}/${f.name}`));
  }
  const { data: wrote } = await s.from("reviews").select("business_id").eq("user_id", me.id);
  const pages = await businessPaths((wrote ?? []).map((r) => r.business_id));
  const { error } = await s.auth.admin.deleteUser(me.id);
  if (error) return { ok: false, message: "We could not delete the account. Try again." };
  await (await userDb()).auth.signOut();
  refreshContent(...pages);
  redirect("/?deleted=1");
}
export async function createCollection(name: string): Promise<Result> {
  const me = await requireUser();
  if (!name.trim()) return { ok: false, message: "Name the collection." };
  const { error } = await (
    await userDb()
  )
    .from("favorite_collections")
    .insert({ user_id: me.id, name: name.trim().slice(0, 80) });
  return error?.code === "23505" ? { ok: false, message: "You already have a collection with that name." } : err(error);
}
export async function deleteCollection(id: string): Promise<Result> {
  await requireUser();
  return err((await (await userDb()).from("favorite_collections").delete().eq("id", id)).error);
}
export async function moveFavorite(id: string, collection: string | null): Promise<Result> {
  await requireUser();
  return err((await (await userDb()).from("favorites").update({ collection_id: collection }).eq("id", id)).error);
}
export async function removeFavorite(id: string): Promise<Result> {
  await requireUser();
  return err((await (await userDb()).from("favorites").delete().eq("id", id)).error);
}
export async function deleteOwnReview(id: string): Promise<Result> {
  await requireUser();
  const db = await userDb(),
    { data: r } = await db.from("reviews").select("business_id").eq("id", id).maybeSingle(),
    { error } = await db.from("reviews").delete().eq("id", id);
  refreshContent(...(r ? await businessPaths([r.business_id]) : []));
  return err(error);
}
export async function clearHistory(): Promise<Result> {
  const me = await requireUser();
  return err((await (await userDb()).from("visitor_history").delete().eq("user_id", me.id)).error);
}
export async function deletePending(kind: string, id: string): Promise<Result> {
  await requireUser();
  if (kind !== "events") return { ok: false, message: "Contact us to withdraw this." };
  return err((await (await userDb()).from("events").delete().eq("id", id)).error);
}
export async function submitJob(v: V): Promise<Result> {
  after(mailOut);
  const me = await requireUser(),
    p = z
      .object({
        title: z.string().trim().min(3, "Enter the job title.").max(160),
        employer_name: z.string().trim().min(2, "Enter the employer.").max(160),
        description: z.string().trim().min(80, "Describe the job in at least 80 characters.").max(8000),
        employment_type: z.enum(["FULL_TIME", "PART_TIME", "CONTRACTOR", "TEMPORARY", "INTERN"], "Choose a type."),
        salary_min: z.coerce.number().min(0).optional(),
        salary_max: z.coerce.number().min(0).optional(),
        salary_unit: z.enum(["HOUR", "WEEK", "MONTH", "YEAR"]).or(z.literal("")).optional(),
        address: t(200),
        zip_code: zipSchema,
        apply_url: urlSchema,
        apply_email: emailOpt,
      })
      .refine((x) => x.apply_url || x.apply_email, { path: ["apply_url"], message: "Add an apply link or email." })
      .refine((x) => !x.salary_min || x.salary_unit, { path: ["salary_unit"], message: "Choose what the pay is per." })
      .safeParse(v);
  if (!p.success) return issues(p.error);
  const { description, ...d } = p.data;
  const html = cleanHtml(
    description
      .split(/\n{2,}/)
      .map((x) => `<p>${x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>")}</p>`)
      .join(""),
  );
  const { error } = await (await userDb()).from("jobs").insert({
    ...d,
    salary_min: d.salary_min || null,
    salary_max: d.salary_max || null,
    salary_unit: d.salary_unit || null,
    slug: slugify(`${d.title} ${d.employer_name}`) + "-" + crypto.randomUUID().slice(0, 5),
    description_html: html,
    posted_at: katyToday(),
    expires_at: addDays(katyToday(), 30),
    submitted_by: me.id,
  });
  return err(error);
}
// ---- Business owners. Row Level Security limits each call to businesses the person owns.
export async function saveOwnerBusiness(id: string, v: V): Promise<Result> {
  const me = await requireUser(),
    p = z
      .object({
        summary: z
          .string()
          .trim()
          .max(400, "Keep this under 400 characters.")
          .transform((x) => x || null),
        description: t(6000),
        email: emailOpt,
        booking_url: urlSchema,
        facebook: urlSchema,
        instagram: urlSchema,
        x_url: urlSchema,
        youtube: urlSchema,
        price_range: z.union([z.literal(""), z.coerce.number().int().min(1).max(4)]).transform((x) => x || null),
        parking: t(200),
        payment_methods: z.array(z.string().max(60)).max(20),
        amenities: z.array(z.string().max(60)).max(40),
        accessibility: z.array(z.string().max(60)).max(20),
        logo_url: z.string().nullable(),
        cover_url: z.string().nullable(),
        cover_alt: t(200),
        faqs: z.array(z.object({ q: z.string().max(300), a: z.string().max(3000) })).max(20),
      })
      .safeParse(noNulls(v));
  if (!p.success) return issues(p.error);
  const own = `${SB_URL}/storage/v1/object/public/media/`;
  if ([p.data.logo_url, p.data.cover_url].some((u) => u && !u.startsWith(own)))
    return { ok: false, message: "Upload images here instead of linking to them." };
  const db = await userDb(),
    { data, error } = await db
      .from("businesses")
      .update({ ...p.data, faqs: p.data.faqs.filter((x) => x.q && x.a) })
      .eq("id", id)
      .select("id");
  if (error || !data?.length) return { ok: false, message: error?.message ?? "You do not manage this listing." };
  void me;
  refreshContent(...(await businessPaths([id])));
  return { ok: true };
}
export async function requestChange(id: string, v: V): Promise<Result> {
  after(mailOut);
  const me = await requireUser(),
    p = z
      .object({
        name: z.string().trim().min(2, "Enter the business name.").max(160),
        phone: phoneSchema,
        website: urlSchema,
        primary_category_id: z.uuid("Choose a category."),
        opening_status: z.enum(["open", "newly_opened", "coming_soon", "temporarily_closed", "closed"]),
        address: t(200),
        city: t(80),
        zip_code: zipSchema,
      })
      .safeParse(v);
  if (!p.success) return issues(p.error);
  const db = await userDb(),
    { data: b } = await db
      .from("businesses")
      .select(
        "name,phone,website,primary_category_id,opening_status,business_locations(address,city,zip_code,is_primary)",
      )
      .eq("id", id)
      .maybeSingle();
  if (!b) return { ok: false, message: "You do not manage this listing." };
  const l = b.business_locations.find((x) => x.is_primary),
    old: V = { ...b, ...(l ?? {}) },
    ch: V = {};
  for (const [k, x] of Object.entries(p.data)) if ((x ?? null) !== (old[k] ?? null)) ch[k] = x ?? "";
  if (!Object.keys(ch).length) return { ok: false, message: "Nothing has changed." };
  if (ch.address || ch.city || ch.zip_code) {
    Object.assign(ch, { address: p.data.address, city: p.data.city, zip_code: p.data.zip_code });
    try {
      const r = await fetch(
          `https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?benchmark=Public_AR_Current&format=json&address=${encodeURIComponent(`${p.data.address}, ${p.data.city}, TX ${p.data.zip_code}`)}`,
          { signal: AbortSignal.timeout(7000) },
        ),
        m = (await r.json()).result?.addressMatches?.[0];
      if (m) Object.assign(ch, { latitude: m.coordinates.y, longitude: m.coordinates.x });
    } catch {
      /* the reviewer can add the position */
    }
  }
  const { count } = await db
    .from("submissions")
    .select("*", { count: "exact", head: true })
    .eq("business_id", id)
    .eq("kind", "business_change")
    .eq("status", "pending");
  if (count) return { ok: false, message: "A change request is already waiting for review." };
  const { error } = await db.from("submissions").insert({
    kind: "business_change",
    user_id: me.id,
    name: me.name,
    email: me.email,
    business_id: id,
    payload: ch,
    message: `Requested changes to ${b.name}`,
  });
  return error ? err(error) : { ok: true };
}
export async function requestRemoval(id: string, reason: string): Promise<Result> {
  after(mailOut);
  const me = await requireUser();
  if (reason.trim().length < 5) return { ok: false, message: "Tell us why." };
  return err(
    (
      await (await userDb()).from("submissions").insert({
        kind: "listing_removal",
        user_id: me.id,
        name: me.name,
        email: me.email,
        business_id: id,
        message: reason.slice(0, 1000),
      })
    ).error,
  );
}
export async function saveReply(review: string, body: string): Promise<Result> {
  const me = await requireUser();
  if (body.trim().length < 2) return { ok: false, message: "Write a reply." };
  const { error } = await (
    await userDb()
  )
    .from("review_replies")
    .upsert({ review_id: review, user_id: me.id, body: body.trim().slice(0, 2000) }, { onConflict: "review_id" });
  return error ? { ok: false, message: "We could not save the reply." } : { ok: true };
}
export async function setInquiry(id: string, status: string): Promise<Result> {
  await requireUser();
  if (!["new", "read", "replied", "archived"].includes(status)) return { ok: false };
  return err((await (await userDb()).from("inquiries").update({ status }).eq("id", id)).error);
}
export async function saveOffer(biz: string, v: V): Promise<Result> {
  after(mailOut);
  const me = await requireUser(),
    p = z
      .object({
        title: z.string().trim().min(3, "Name the offer.").max(160),
        kind: z.enum(["deal", "kids-eat-free", "happy-hour"]),
        description: t(1000),
        days: z.array(z.coerce.number().int().min(0).max(6)),
        time_text: t(100),
        terms: t(500),
        starts_on: z.string().transform((x) => x || null),
        ends_on: z.string().transform((x) => x || null),
      })
      .refine((x) => !x.starts_on || !x.ends_on || x.ends_on >= x.starts_on, {
        path: ["ends_on"],
        message: "The end must be after the start.",
      })
      .safeParse(v);
  if (!p.success) return issues(p.error);
  const { error } = await (await userDb()).from("deals").insert({
    ...p.data,
    business_id: biz,
    submitted_by: me.id,
    slug: slugify(p.data.title) + "-" + crypto.randomUUID().slice(0, 6),
  });
  return error ? { ok: false, message: "You do not manage this listing." } : { ok: true };
}
export async function deleteOwned(kind: "deals" | "events", id: string): Promise<Result> {
  await requireUser();
  if (!["deals", "events"].includes(kind)) return { ok: false };
  const { error } = await (await userDb()).from(kind).delete().eq("id", id);
  refreshContent();
  return err(error);
}
export async function addClaimInfo(claim: string, message: string): Promise<Result> {
  await requireUser();
  if (message.trim().length < 10) return { ok: false, message: "Write at least 10 characters." };
  const db = await userDb(),
    { data } = await db.from("business_claims").select("message").eq("id", claim).maybeSingle();
  if (!data) return { ok: false, message: "Not found." };
  return err(
    (
      await db
        .from("business_claims")
        .update({ message: `${data.message ?? ""}\n\nAdded later: ${message.trim()}`.slice(0, 5000) })
        .eq("id", claim)
    ).error,
  );
}
