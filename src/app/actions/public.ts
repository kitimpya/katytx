"use server";
import { after } from "next/server";
import { mailOut } from "@/lib/notify";
import { businessPaths, refreshContent } from "@/lib/refresh";
import { getSettings } from "@/lib/data";
import { katyToIso, slugify } from "@/lib/format";
import { getMe } from "@/lib/auth";
import { ROLES } from "@/lib/listing-types";
import { allow } from "@/lib/limit";
import { secretDb, userDb } from "@/lib/supabase/server";
import {
  businessSchema,
  contactSchema,
  eventSchema,
  inquirySchema,
  issues,
  reportSchema,
  reviewSchema,
  type Result,
} from "@/lib/validate";
type V = Record<string, unknown>;
const spam = (v: V) => Boolean(v.company_url) || Number(v.elapsed) < 1500;
const DOWN: Result = { ok: false, message: "This form is not connected yet. Please try again later." },
  SLOW: Result = { ok: false, message: "Too many messages from your connection. Try again in an hour." },
  FAIL: Result = { ok: false, message: "We could not save that. Please try again." };
export async function submitMessage(kind: "contact" | "report", v: V): Promise<Result> {
  after(mailOut);
  if (spam(v)) return { ok: true };
  const p = (kind === "contact" ? contactSchema : reportSchema).safeParse(v);
  if (!p.success) return issues(p.error);
  if (!(await allow("message", 6, 3600))) return SLOW;
  const db = secretDb();
  if (!db) return DOWN;
  const me = await getMe(),
    d = p.data as { name?: string; email?: string | null; message: string; page_url?: string };
  const { error } = await db.from("submissions").insert({
    kind: kind === "contact" ? "contact" : "problem_report",
    user_id: me?.id ?? null,
    name: d.name ?? me?.name ?? null,
    email: d.email ?? me?.email ?? null,
    page_url: d.page_url ?? null,
    message: d.message,
  });
  return error ? FAIL : { ok: true };
}
export async function submitInquiry(business: string, v: V): Promise<Result> {
  after(mailOut);
  if (spam(v)) return { ok: true };
  const p = inquirySchema.safeParse(v);
  if (!p.success) return issues(p.error);
  if (!(await allow("inquiry", 8, 3600))) return SLOW;
  const db = secretDb();
  if (!db) return DOWN;
  const { data: b } = await db
    .from("businesses")
    .select("id,business_owners(user_id)")
    .eq("id", business)
    .eq("status", "published")
    .maybeSingle();
  if (!b?.business_owners?.length)
    return {
      ok: false,
      message:
        "This business has not claimed its listing, so it cannot receive messages here. Use the phone number or website instead.",
    };
  const { error } = await db.from("inquiries").insert({ business_id: business, ...p.data });
  return error ? FAIL : { ok: true };
}
async function member(): Promise<{ me: NonNullable<Awaited<ReturnType<typeof getMe>>> } | { err: Result }> {
  const me = await getMe();
  return !me
    ? { err: { ok: false, message: "Your session has ended. Sign in and try again." } }
    : me.status !== "active"
      ? { err: { ok: false, message: "Your account is suspended. Contact us for help." } }
      : { me };
}
async function freeSlug(table: string, base: string) {
  const db = secretDb() ?? (await userDb());
  const { data } = await db.from(table).select("slug").like("slug", `${base}%`).limit(500);
  const s = new Set((data ?? []).map((x) => x.slug));
  let c = base || "listing",
    i = 2;
  while (s.has(c)) c = `${base}-${i++}`;
  return c;
}
async function locate(q: string) {
  try {
    const r = await fetch(
      `https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?benchmark=Public_AR_Current&format=json&address=${encodeURIComponent(q)}`,
      { signal: AbortSignal.timeout(7000) },
    );
    const m = (await r.json()).result?.addressMatches?.[0];
    return m ? { latitude: m.coordinates.y as number, longitude: m.coordinates.x as number } : {};
  } catch {
    return {};
  }
}
export async function submitBusiness(v: V): Promise<Result> {
  after(mailOut);
  if (spam(v)) return { ok: true };
  const p = businessSchema.safeParse(v);
  if (!p.success) return issues(p.error);
  const m = await member();
  if ("err" in m) return m.err;
  if (!(await getSettings()).rules.business_submissions_open)
    return { ok: false, message: "Submissions are closed for now." };
  if (!(await allow("business", 10, 86400))) return SLOW;
  const db = await userDb(),
    d = p.data;
  if (!v.confirmed) {
    const { data } = await db.rpc("search_listings", { q: d.name, lim: 5 });
    const hit = (data?.rows ?? []).filter(
      (r: { name: string; zip_code: string | null; phone: string | null }) =>
        (slugify(r.name) === slugify(d.name) && r.zip_code === d.zip_code) || (d.phone && r.phone === d.phone),
    );
    if (hit.length)
      return {
        ok: false,
        message: "This may already be listed. If it is yours, claim it instead.",
        matches: hit.map((r: { name: string; slug: string; address: string | null }) => ({
          name: r.name,
          slug: r.slug,
          address: r.address,
        })),
      };
  }
  const id = crypto.randomUUID(),
    { error } = await db.from("businesses").insert({
      id,
      slug: await freeSlug("businesses", slugify(d.name)),
      name: d.name,
      summary: d.summary,
      primary_category_id: d.category,
      phone: d.phone,
      email: d.email,
      website: d.website,
      opening_status: d.opening_status,
      description: d.description,
      facebook: d.facebook,
      instagram: d.instagram,
      submitted_by: m.me.id,
    });
  if (error) return FAIL;
  const g = await locate(`${d.address}, ${d.city}, TX ${d.zip_code}`);
  const place = crypto.randomUUID(),
    a = await db.from("business_locations").insert({
      id: place,
      business_id: id,
      address: d.address,
      city: d.city,
      zip_code: d.zip_code,
      is_primary: true,
      ...g,
    }),
    b = await db.from("business_categories").insert({ business_id: id, category_id: d.category });
  if (a.error || b.error) {
    await secretDb()?.from("businesses").delete().eq("id", id);
    return FAIL;
  }
  const more = [...new Set(d.more ?? [])].filter((c) => c !== d.category),
    extra = await Promise.all([
      more.length
        ? db.from("business_categories").insert(more.map((c) => ({ business_id: id, category_id: c })))
        : { error: null },
      d.services?.length
        ? db
            .from("business_services")
            .insert([...new Set(d.services)].map((name, sort) => ({ business_id: id, name, sort })))
        : { error: null },
      d.hours?.length
        ? db.from("business_hours").insert(
            d.hours.map((h) => ({
              location_id: place,
              day: h.day,
              is_closed: h.is_closed,
              opens: h.is_closed ? null : h.opens,
              closes: h.is_closed ? null : h.closes,
            })),
          )
        : { error: null },
      // Someone who runs the business also asks to manage it. An administrator decides.
      d.person && d.role && d.role !== ROLES[3]
        ? db.from("business_claims").insert({
            business_id: id,
            user_id: m.me.id,
            contact_name: d.person,
            job_title: d.role,
            phone: d.phone,
            email: m.me.email,
            message: "Sent together with the new listing.",
          })
        : { error: null },
    ]);
  if (extra.some((x) => x.error))
    return {
      ok: true,
      id,
      message:
        "We have the main details, but some extras such as hours or services were not saved. Add them after approval.",
    };
  return { ok: true, id };
}
export async function submitEvent(v: V, business?: string): Promise<Result> {
  after(mailOut);
  if (spam(v)) return { ok: true };
  const p = eventSchema.safeParse(v);
  if (!p.success) return issues(p.error);
  const m = await member();
  if ("err" in m) return m.err;
  if (!(await getSettings()).rules.event_submissions_open)
    return { ok: false, message: "Submissions are closed for now." };
  if (!(await allow("event", 15, 86400))) return SLOW;
  const { starts, ends, is_free, ...d } = p.data,
    db = await userDb(),
    id = crypto.randomUUID(),
    at = katyToIso(starts.slice(0, 16));
  if (new Date(at) < new Date())
    return { ok: false, message: "Check the highlighted fields.", errors: { starts: "Choose a date in the future." } };
  const { error } = await db.from("events").insert({
    id,
    slug: await freeSlug("events", slugify(`${d.title} ${starts.slice(0, 4)}`)),
    ...d,
    is_free: !!is_free,
    submitted_by: m.me.id,
    business_id: business ?? null,
    ...(await locate(`${d.address}, Katy, TX ${d.zip_code ?? ""}`)),
  });
  if (error) return FAIL;
  const o = await db
    .from("event_occurrences")
    .insert({ event_id: id, starts_at: at, ends_at: ends ? katyToIso(ends.slice(0, 16)) : null });
  if (o.error) {
    await db.from("events").delete().eq("id", id);
    return FAIL;
  }
  return { ok: true, id };
}
export async function submitReview(business: string, v: V): Promise<Result> {
  after(mailOut);
  const p = reviewSchema.safeParse(v);
  if (!p.success) return issues(p.error);
  const m = await member();
  if ("err" in m) return m.err;
  if (!(await allow("review", 10, 86400))) return SLOW;
  const db = await userDb();
  const { data: old } = await db
    .from("reviews")
    .select("id")
    .eq("business_id", business)
    .eq("user_id", m.me.id)
    .maybeSingle();
  const { error } = old
    ? await db.from("reviews").update(p.data).eq("id", old.id)
    : await db.from("reviews").insert({ business_id: business, user_id: m.me.id, author_name: m.me.name, ...p.data });
  const done = async (what: string): Promise<Result> => {
    const { data } = await db
      .from("reviews")
      .select("status")
      .eq("business_id", business)
      .eq("user_id", m.me.id)
      .maybeSingle();
    if (data?.status !== "approved") return { ok: true, message: `Thank you. ${what} will appear after we check it.` };
    refreshContent(...(await businessPaths([business])));
    return { ok: true, message: `Thank you. ${what} is live.` };
  };
  return error
    ? error.code === "42501"
      ? { ok: false, message: "You cannot review a business you manage." }
      : FAIL
    : done(old ? "Your updated review" : "Your review");
}
export async function reportReview(review: string, reason: string): Promise<Result> {
  after(mailOut);
  const m = await member();
  if ("err" in m) return m.err;
  if (reason.trim().length < 5) return { ok: false, message: "Tell us what is wrong with this review." };
  if (!(await allow("report", 20, 86400))) return SLOW;
  const { error } = await (await userDb()).from("submissions").insert({
    kind: "review_report",
    user_id: m.me.id,
    name: m.me.name,
    email: m.me.email,
    review_id: review,
    message: reason.slice(0, 1000),
  });
  return error ? FAIL : { ok: true };
}
export async function submitClaim(business: string, form: FormData): Promise<Result> {
  after(mailOut);
  const m = await member();
  if ("err" in m) return m.err;
  if (!(await allow("claim", 10, 86400))) return SLOW;
  const g = (k: string) =>
      String(form.get(k) ?? "")
        .trim()
        .slice(0, 1000),
    files = form.getAll("evidence").filter((f): f is File => f instanceof File && f.size > 0);
  if (g("contact_name").length < 2)
    return { ok: false, message: "Check the highlighted fields.", errors: { contact_name: "Enter your name." } };
  if (g("message").length < 10)
    return {
      ok: false,
      message: "Check the highlighted fields.",
      errors: { message: "Explain how you are connected to the business." },
    };
  if (files.length > 3) return { ok: false, errors: { evidence: "Attach up to 3 files." } };
  const db = await userDb(),
    paths: string[] = [];
  for (const f of files) {
    if (f.size > 5e6 || !["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(f.type))
      return { ok: false, errors: { evidence: "Use PDF, JPG, PNG or WebP files under 5 MB." } };
    const path = `${m.me.id}/${crypto.randomUUID()}.${f.type.split("/")[1]}`;
    const { error } = await db.storage.from("claims").upload(path, f, { contentType: f.type });
    if (error) return { ok: false, message: "A file did not upload. Try again." };
    paths.push(path);
  }
  const { error } = await db.from("business_claims").insert({
    business_id: business,
    user_id: m.me.id,
    contact_name: g("contact_name"),
    job_title: g("job_title") || null,
    phone: g("phone") || null,
    email: m.me.email,
    message: g("message"),
    evidence_paths: paths,
  });
  return error
    ? {
        ok: false,
        message:
          error.code === "23505"
            ? "You already have an open claim for this business. See My Submissions."
            : FAIL.message,
      }
    : { ok: true };
}
