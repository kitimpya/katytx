"use server";
import { after } from "next/server";
import { mailOut } from "@/lib/notify";
import { imageFiles } from "@/lib/store-image";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { coerce } from "@/lib/admin/coerce";
import { RESOURCES } from "@/lib/admin/resources";
import type { LinkRules } from "@/lib/autolink";
import { AWARD } from "@/lib/badges";
import { katyToday, katyToIso, slugify } from "@/lib/format";
import { businessPaths, refreshContent } from "@/lib/refresh";
import { secretDb, userDb } from "@/lib/supabase/server";
import type { Result } from "@/lib/validate";
type V = Record<string, unknown>;
const say = (e: { code?: string; message: string }): Result => ({
  ok: false,
  message:
    e.code === "23505"
      ? "Another record already uses that name, slug or address."
      : e.code === "23503"
        ? "Something else still uses this record."
        : e.code === "23514"
          ? "One of the values is not allowed. Check dates, numbers and choices."
          : e.message,
});
/** Public addresses of records, read before and after a change so an old address updates too. */
async function pathsOf(key: string, ids: string[]): Promise<string[]> {
  const r = RESOURCES[key];
  if (r.business) return businessPaths(ids);
  if (!r.preview || !ids.length) return [];
  const { data } = await (await userDb()).from(r.table).select("*").in("id", ids.slice(0, 50));
  const own = (data ?? []).map((x) => r.preview!(x)).filter((p): p is string => Boolean(p));
  // Their list page too, such as /events/.
  const list = key === "attractions" ? "/things-to-do/" : /^(\/[a-z-]+\/)[^/]+\/$/.exec(own[0] ?? "")?.[1];
  return list ? [list, ...own] : own;
}
/** Businesses behind a review or a reply. */
async function reviewPaths(kind: "review" | "reply", id: string) {
  const db = await userDb();
  let review = id;
  if (kind === "reply")
    review = (await db.from("review_replies").select("review_id").eq("id", id).maybeSingle()).data?.review_id ?? "";
  const { data } = review
    ? await db.from("reviews").select("business_id").eq("id", review).maybeSingle()
    : { data: null };
  return data ? businessPaths([data.business_id]) : [];
}
export async function saveRecord(key: string, id: string, v: V): Promise<Result> {
  after(mailOut);
  await requireAdmin();
  const r = RESOURCES[key];
  if (!r) return { ok: false, message: "Unknown content type." };
  const { out, errors } = coerce(r, v),
    isNew = id === "new",
    db = await userDb();
  let dates: { starts: string; ends: string }[] = [];
  if (key === "events") {
    dates = (Array.isArray(v.dates) ? v.dates : []).filter((d) => d?.starts);
    if (!dates.length) errors.dates = "Add at least one date.";
    if (dates.some((d) => d.ends && d.ends < d.starts)) errors.dates = "An end time is before its start time.";
  }
  if (key === "jobs" && !out.apply_url && !out.apply_email) errors.apply_url = "Add an apply link or email.";
  if (r.business && out.summary && String(out.summary).length > 400) errors.summary = "Keep this under 400 characters.";
  if (Object.keys(errors).length) return { ok: false, message: "Check the highlighted fields.", errors };
  if (r.fields.some((f) => f.name === "slug") && !out.slug) {
    let s = slugify(String(out[r.label] ?? "item")),
      i = 2;
    const base = s;
    for (;;) {
      const { data } = await db.from(r.table).select("id").eq("slug", s).limit(1);
      if (!data?.length || data[0].id === id) break;
      s = `${base}-${i++}`;
    }
    out.slug = s;
  }
  const before = isNew ? [] : await pathsOf(key, [id]);
  const q = isNew ? db.from(r.table).insert(out) : db.from(r.table).update(out).eq("id", id),
    { data, error } = await q.select("id").maybeSingle();
  if (error) return say(error);
  if (!data) return { ok: false, message: "This record no longer exists." };
  const rid = data.id as string;
  if (r.business && out.primary_category_id) {
    const c = await db
      .from("business_categories")
      .upsert({ business_id: rid, category_id: out.primary_category_id }, { ignoreDuplicates: true });
    if (c.error) return say(c.error);
  }
  if (key === "events") {
    const d = await db.from("event_occurrences").delete().eq("event_id", rid),
      n = d.error
        ? d
        : await db.from("event_occurrences").insert(
            dates.map((x) => ({
              event_id: rid,
              starts_at: katyToIso(x.starts.slice(0, 16)),
              ends_at: x.ends ? katyToIso(x.ends.slice(0, 16)) : null,
            })),
          );
    if (n.error) return say(n.error);
  }
  refreshContent(...before, ...(await pathsOf(key, [rid])));
  return { ok: true, id: rid };
}
export async function bulkAction(key: string, ids: string[], action: string): Promise<Result> {
  after(mailOut);
  await requireAdmin();
  const r = RESOURCES[key];
  if (!r || !ids.length || ids.length > 500 || !ids.every((i) => /^[0-9a-f-]{36}$/.test(i)))
    return { ok: false, message: "Choose up to 500 records." };
  const db = await userDb(),
    [verb, val] = action.split(":"),
    pages = await pathsOf(key, ids);
  const { error, count } =
    verb === "delete"
      ? await db.from(r.table).delete({ count: "exact" }).in("id", ids)
      : verb === "status" && r.statuses?.includes(val)
        ? await db.from(r.table).update({ status: val }, { count: "exact" }).in("id", ids)
        : /^(on|off)$/.test(verb) && r.flags?.includes(val)
          ? await db
              .from(r.table)
              .update(
                {
                  [val]: verb === "on",
                  ...(val === "verified" && verb === "on"
                    ? { last_verified: new Date().toISOString().slice(0, 10) }
                    : {}),
                },
                { count: "exact" },
              )
              .in("id", ids)
          : { error: { message: "Unknown action." }, count: 0 };
  if (error) return say(error);
  refreshContent(...pages);
  return { ok: true, message: `${count ?? ids.length} updated.` };
}
export async function moderate(kind: "review" | "reply", id: string, status: string): Promise<Result> {
  after(mailOut);
  await requireAdmin();
  const ok = kind === "review" ? ["approved", "rejected", "spam", "pending"] : ["approved", "rejected"];
  if (!ok.includes(status)) return { ok: false, message: "Unknown status." };
  const { error } = await (
    await userDb()
  )
    .from(kind === "review" ? "reviews" : "review_replies")
    .update({ status, ...(kind === "review" && status === "approved" ? { report_count: 0 } : {}) })
    .eq("id", id);
  if (error) return say(error);
  refreshContent(...(await reviewPaths(kind, id)));
  revalidatePath("/admin/reviews");
  return { ok: true };
}
export async function removeReview(id: string): Promise<Result> {
  await requireAdmin();
  const pages = await reviewPaths("review", id);
  const { error } = await (await userDb()).from("reviews").delete().eq("id", id);
  if (error) return say(error);
  refreshContent(...pages);
  return { ok: true };
}
export async function decideClaim(id: string, decision: string, note: string): Promise<Result> {
  after(mailOut);
  await requireAdmin();
  if (decision !== "approved" && note.trim().length < 5)
    return { ok: false, message: "Write a short note so the owner knows why." };
  const { error } = await (await userDb()).rpc("decide_claim", { claim: id, decision, note: note.trim() || null });
  if (error) return say(error);
  const { data: c } = await (await userDb()).from("business_claims").select("business_id").eq("id", id).maybeSingle();
  refreshContent(...(c ? await businessPaths([c.business_id]) : []));
  return { ok: true };
}
export async function evidenceUrl(path: string): Promise<string | null> {
  await requireAdmin();
  const { data } = await (await userDb()).storage.from("claims").createSignedUrl(path, 120);
  return data?.signedUrl ?? null;
}
export async function decideSubmission(id: string, approve: boolean, note: string): Promise<Result> {
  after(mailOut);
  await requireAdmin();
  const db = await userDb(),
    { data: s } = await db.from("submissions").select("kind,payload,business_id").eq("id", id).maybeSingle();
  if (!s) return { ok: false, message: "Not found." };
  const pages = s.business_id ? await businessPaths([s.business_id]) : [];
  if (["business_change", "listing_removal"].includes(s.kind)) {
    const { error } = await db.rpc("apply_change_request", { sub: id, approve, note: note || null });
    if (error) return say(error);
  } else {
    const { error } = await db
      .from("submissions")
      .update({ status: approve ? "resolved" : "rejected", admin_note: note || null })
      .eq("id", id);
    if (error) return say(error);
  }
  refreshContent(...pages);
  return { ok: true };
}
export async function giveBadge(biz: string, badge: string, note: string, until: string): Promise<Result> {
  await requireAdmin();
  if (!Object.hasOwn(AWARD, badge)) return { ok: false, message: "Choose a badge." };
  if (until && !(/^\d{4}-\d{2}-\d{2}$/.test(until) && until >= katyToday()))
    return { ok: false, message: "Choose an end date from today on." };
  const { error } = await (
    await userDb()
  ).rpc("give_badge", { biz, kind: badge, why: note.slice(0, 300) || null, until: until || null });
  if (error) return say(error);
  refreshContent(...(await businessPaths([biz])));
  return { ok: true };
}
export async function takeBadge(award: string, biz: string): Promise<Result> {
  await requireAdmin();
  const { error } = await (await userDb()).rpc("take_badge", { award });
  if (error) return say(error);
  refreshContent(...(await businessPaths([biz])));
  return { ok: true };
}
export async function setRole(user: string, role: string, on: boolean): Promise<Result> {
  const me = await requireAdmin();
  if (role === "admin" && !me.roles.includes("super_admin"))
    return { ok: false, message: "Only the super administrator can add or remove administrators." };
  if (!["admin", "business_owner"].includes(role)) return { ok: false, message: "Unknown role." };
  if (user === me.id && role === "admin" && !on)
    return { ok: false, message: "You cannot remove your own administrator role." };
  const db = await userDb(),
    { error } = on
      ? await db.from("user_roles").upsert({ user_id: user, role })
      : await db.from("user_roles").delete().match({ user_id: user, role });
  return error ? say(error) : { ok: true };
}
export async function setSuspended(user: string, on: boolean): Promise<Result> {
  const me = await requireAdmin();
  if (user === me.id) return { ok: false, message: "You cannot suspend yourself." };
  const { error } = await (
    await userDb()
  )
    .from("profiles")
    .update({ status: on ? "suspended" : "active" })
    .eq("id", user);
  if (error) return say(error);
  await secretDb()?.auth.admin.updateUserById(user, { ban_duration: on ? "87600h" : "none" });
  return { ok: true };
}
export async function saveSetting(key: string, value: V): Promise<Result> {
  await requireAdmin();
  if (!["site", "home", "social", "nav", "footer", "rules", "newsletter", "pricing", "links"].includes(key))
    return { ok: false, message: "Unknown setting." };
  const urls = [...(key === "social" ? Object.values(value) : [])].filter(Boolean) as string[];
  if (urls.some((u) => !/^https?:\/\/\S+\.\S+/.test(u)))
    return { ok: false, message: "Social links must start with https://." };
  if (key === "home" && Array.isArray(value.tiles)) {
    const t = value.tiles as { label: string; href: string; icon: string }[];
    if (t.length > 18) return { ok: false, message: "Use up to 18 tiles." };
    if (t.some((x) => !x.label?.trim() || !/^(\/(?!\/)|https:\/\/)\S*$/.test(x.href ?? "")))
      return { ok: false, message: "Each tile needs a name and an address that starts with / or https://." };
  }
  if (key === "pricing" && !Object.values(value).every((n) => typeof n === "number" && n >= 0 && n <= 10000))
    return { ok: false, message: "Prices must be numbers from 0 to 10,000." };
  if (key === "links") {
    const v = value as Partial<LinkRules>;
    if (typeof v.on !== "boolean" || !Number.isInteger(v.max) || v.max! < 1 || v.max! > 20)
      return { ok: false, message: "Links per page must be a number from 1 to 20." };
    if (!Array.isArray(v.rules) || !Array.isArray(v.off) || v.rules.length > 200 || v.off.length > 200)
      return { ok: false, message: "Use up to 200 words in each list." };
    for (const r of v.rules) {
      if (String(r.phrase ?? "").trim().length < 4)
        return { ok: false, message: "Each word or phrase needs 4 letters or more." };
      if (!/^\/(?:[a-z0-9-]+\/)+$/.test(r.path ?? ""))
        return { ok: false, message: `“${r.phrase}” needs a page of this site, such as /things-to-do/parks/.` };
    }
  }
  const { error } = await (await userDb()).from("website_settings").upsert({ key, value, is_public: true });
  if (error) return say(error);
  if (key === "home" && Array.isArray(value.featured_businesses)) {
    const db = await userDb(),
      ids = value.featured_businesses as string[];
    await db.from("businesses").update({ featured: false }).eq("featured", true);
    if (ids.length) await db.from("businesses").update({ featured: true }).in("id", ids);
  }
  refreshContent(key === "pricing" && "/advertise-with-us/");
  // The name, menu, footer and social links are on every page.
  if (["site", "nav", "footer", "social"].includes(key)) revalidatePath("/", "layout");
  return { ok: true };
}
export async function mergeBusinesses(keep: string, dup: string): Promise<Result> {
  await requireAdmin();
  const pages = await businessPaths([keep, dup]);
  const { error } = await (await userDb()).rpc("merge_businesses", { keep, dup });
  if (error) return say(error);
  refreshContent(...pages);
  return { ok: true };
}
export async function setOwner(biz: string, email: string, on: boolean): Promise<Result> {
  await requireAdmin();
  const db = await userDb(),
    { data } = await db.from("profiles").select("id").eq("email", email.trim().toLowerCase()).maybeSingle();
  if (!data) return { ok: false, message: "No account uses that email. Ask the owner to register first." };
  const { error } = await db.rpc("set_owner", { biz, usr: data.id, assign: on });
  if (error) return say(error);
  refreshContent(...(await businessPaths([biz])));
  return { ok: true };
}
export async function findBusinesses(q: string) {
  await requireAdmin();
  const { data } = await (
    await userDb()
  )
    .from("businesses")
    .select("id,name,slug,status,business_locations(address,zip_code,is_primary)")
    .ilike("name", `%${q.replace(/[%_]/g, "")}%`)
    .order("name")
    .limit(15);
  return (data ?? []).map((b) => ({
    id: b.id as string,
    name: b.name as string,
    sub: b.business_locations?.find((l) => l.is_primary)?.address ?? b.status,
  }));
}
export async function deleteMedia(id: string): Promise<Result> {
  await requireAdmin();
  const db = await userDb(),
    { data } = await db.from("media").select("path").eq("id", id).maybeSingle();
  if (!data) return { ok: false, message: "Not found." };
  await db.storage.from("media").remove(imageFiles(data.path));
  const { error } = await db.from("media").delete().eq("id", id);
  return error ? say(error) : { ok: true };
}
export async function updateMedia(id: string, alt: string, credit: string): Promise<Result> {
  await requireAdmin();
  const { error } = await (
    await userDb()
  )
    .from("media")
    .update({ alt: alt.slice(0, 300) || null, credit: credit.slice(0, 200) || null })
    .eq("id", id);
  return error ? say(error) : { ok: true };
}
export async function rollbackImport(id: string): Promise<Result> {
  await requireAdmin();
  const { data, error } = await (await userDb()).rpc("rollback_import", { imp: id });
  if (error) return say(error);
  refreshContent();
  // An undone import can touch any page.
  revalidatePath("/", "layout");
  return { ok: true, message: `${data.removed} removed, ${data.restored} put back.` };
}
