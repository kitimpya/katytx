"use server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { cleanHtml } from "@/lib/admin/coerce";
import { getSettings } from "@/lib/data";
import { SITE } from "@/lib/env";
import { allow } from "@/lib/limit";
import { MAIL_READY, confirmMail, esc, layout, sendMail } from "@/lib/mail";
import { secretDb, userDb } from "@/lib/supabase/server";
import type { Result } from "@/lib/validate";
const token = z.uuid();
/** The answer never says whether an address was already on the list. */
export async function subscribe(v: {
  email: string;
  lang: string;
  company_url?: string;
  elapsed: number;
}): Promise<Result> {
  const p = z.email().max(254).safeParse(String(v.email).trim().toLowerCase());
  if (!p.success) return { ok: false, message: "Enter a valid email address." };
  const done: Result = {
    ok: true,
    message: MAIL_READY
      ? "Check your email and open our link to finish."
      : "Thank you. Before the first issue, we will email you a link to confirm.",
  };
  if (v.company_url || Number(v.elapsed) < 1200) return done;
  if (!(await allow("newsletter", 6, 3600)))
    return { ok: false, message: "Too many tries from your connection. Try again in an hour." };
  const db = secretDb();
  if (!db) return { ok: false, message: "This form is not connected yet. Please try again later." };
  const lang = v.lang === "es" ? "es" : "en",
    { data: old, error } = await db
      .from("newsletter_subscribers")
      .select("id,status,token,asked_at")
      .eq("email", p.data)
      .maybeSingle();
  if (error) return { ok: false, message: "We could not save that. Please try again." };
  if (old?.status === "confirmed") return done;
  const { data: s, error: e } = old
    ? await db
        .from("newsletter_subscribers")
        .update({ status: "pending", lang, unsubscribed_at: null })
        .eq("id", old.id)
        .select("id,email,token,lang")
        .single()
    : await db.from("newsletter_subscribers").insert({ email: p.data, lang }).select("id,email,token,lang").single();
  if (e) return { ok: false, message: "We could not save that. Please try again." };
  // One confirmation email an hour for each address, so the form cannot be used to flood someone.
  if (MAIL_READY && !(old?.asked_at && Date.now() - Date.parse(old.asked_at) < 3600000)) {
    if (await sendMail([confirmMail(s)]))
      return { ok: false, message: "We could not send the confirmation email. Please try again later." };
    await db.from("newsletter_subscribers").update({ asked_at: new Date().toISOString() }).eq("id", s.id);
  }
  return done;
}
async function change(t: string, row: object, from: string[]): Promise<Result> {
  const db = secretDb();
  if (!token.safeParse(t).success || !db)
    return { ok: false, message: "This link is not complete. Open it again from your email." };
  const { data, error } = await db
    .from("newsletter_subscribers")
    .update(row)
    .eq("token", t)
    .in("status", from)
    .select("id");
  if (error) return { ok: false, message: "That did not work. Please try again." };
  if (data.length) return { ok: true };
  return { ok: false, message: "This link no longer works. You can sign up again below." };
}
export async function confirmSubscription(t: string) {
  return change(t, { status: "confirmed", confirmed_at: new Date().toISOString() }, ["pending", "confirmed"]);
}
export async function unsubscribe(t: string) {
  return change(t, { status: "unsubscribed", unsubscribed_at: new Date().toISOString() }, [
    "pending",
    "confirmed",
    "unsubscribed",
  ]);
}
/* Administrator --------------------------------------------------------------------------------- */
export async function saveIssue(id: string | null, subject: string, html: string): Promise<Result & { id?: string }> {
  await requireAdmin();
  const s = subject.trim(),
    body = cleanHtml(html);
  if (s.length < 3 || s.length > 150) return { ok: false, message: "Write a subject of 3 to 150 characters." };
  if (body.replace(/<[^>]+>/g, "").trim().length < 20) return { ok: false, message: "Write the newsletter first." };
  const db = await userDb(),
    { data, error } = id
      ? await db
          .from("newsletter_issues")
          .update({ subject: s, body_html: body })
          .eq("id", id)
          .eq("status", "draft")
          .select("id")
          .maybeSingle()
      : await db.from("newsletter_issues").insert({ subject: s, body_html: body }).select("id").single();
  if (error) return { ok: false, message: error.message };
  return data ? { ok: true, id: data.id } : { ok: false, message: "This issue has already been sent." };
}
export async function deleteIssue(id: string): Promise<Result> {
  await requireAdmin();
  const { error } = await (await userDb()).from("newsletter_issues").delete().eq("id", id).eq("status", "draft");
  return error ? { ok: false, message: error.message } : { ok: true };
}
const issueMail = (
  i: { subject: string; body_html: string },
  s: { email: string; token: string; lang: string },
  address: string,
) => {
  const u = `${SITE}/newsletter/unsubscribe/?t=${s.token}`,
    es = s.lang === "es";
  return {
    to: s.email,
    subject: i.subject,
    // Links and pictures in an email need the full address.
    html: layout(
      i.body_html.replace(/(href|src)="\//g, `$1="${SITE}/`),
      `${es ? "Recibes este correo porque te suscribiste en" : "You get this email because you signed up at"} explorekatytx.com. <a href="${u}${es ? "&lang=es" : ""}" style="color:#5C5A57">${es ? "Cancelar suscripción" : "Unsubscribe"}</a><br>${esc(address)}`,
      s.lang,
    ),
    unsubscribe: `${SITE}/api/newsletter/unsubscribe/?t=${s.token}`,
  };
};
const ready = async () => {
  if (!MAIL_READY) return "Email is not connected. Add RESEND_API_KEY and NEWSLETTER_FROM first.";
  if (((await getSettings()).newsletter?.address ?? "").trim().length < 10)
    return "Add your postal address below first. U.S. law requires it in every newsletter.";
  return null;
};
export async function testIssue(id: string): Promise<Result> {
  const me = await requireAdmin(),
    stop = await ready();
  if (stop) return { ok: false, message: stop };
  const { data: i } = await (
    await userDb()
  )
    .from("newsletter_issues")
    .select("subject,body_html")
    .eq("id", id)
    .maybeSingle();
  if (!i) return { ok: false, message: "Save the issue first." };
  const e = await sendMail([
    issueMail(
      { ...i, subject: `[Test] ${i.subject}` },
      { email: me.email, token: "00000000-0000-4000-8000-000000000000", lang: "en" },
      (await getSettings()).newsletter!.address,
    ),
  ]);
  return e ? { ok: false, message: e } : { ok: true, message: `Test sent to ${me.email}.` };
}
/** Sends up to 300 at a time. The page calls it again until nobody is left. */
export async function sendIssue(id: string): Promise<Result & { left?: number; sent?: number }> {
  await requireAdmin();
  const stop = await ready();
  if (stop) return { ok: false, message: stop };
  const db = await userDb(),
    address = (await getSettings()).newsletter!.address,
    { data: i } = await db.from("newsletter_issues").select("*").eq("id", id).neq("status", "sent").maybeSingle();
  if (!i) return { ok: false, message: "This issue has already been sent." };
  if (i.status === "draft") {
    const { count } = await db
      .from("newsletter_subscribers")
      .select("*", { count: "exact", head: true })
      .eq("status", "confirmed");
    if (!count) return { ok: false, message: "Nobody has confirmed yet, so there is no one to send it to." };
    await db.from("newsletter_issues").update({ status: "sending" }).eq("id", id);
  }
  let sent = 0;
  for (let k = 0; k < 3; k++) {
    const { data: q, error } = await db.rpc("newsletter_queue", { issue: id, lim: 100 });
    if (error) return { ok: false, message: error.message };
    const list = q as { id: string; email: string; token: string; lang: string }[];
    if (!list.length) break;
    // The same group always gets the same key, so a retry after a dropped connection is not sent twice.
    const e = await sendMail(
      list.map((s) => issueMail(i, s, address)),
      `${id}-${list[0].id}-${list.length}`,
    );
    if (e) return { ok: false, message: `${e} ${sent} were sent. Press Send again to continue.` };
    const { error: w } = await db
      .from("newsletter_sends")
      .insert(list.map((s) => ({ issue_id: id, subscriber_id: s.id })));
    if (w) return { ok: false, message: w.message };
    sent += list.length;
    await new Promise((r) => setTimeout(r, 600));
  }
  const { data: rest } = await db.rpc("newsletter_queue", { issue: id, lim: 1 }),
    left = (rest as unknown[] | null)?.length ?? 0;
  if (!left)
    await db.from("newsletter_issues").update({ status: "sent", sent_at: new Date().toISOString() }).eq("id", id);
  return { ok: true, left, sent };
}
/** For people who signed up before email was connected. */
export async function askPending(): Promise<Result> {
  await requireAdmin();
  if (!MAIL_READY)
    return { ok: false, message: "Email is not connected. Add RESEND_API_KEY and NEWSLETTER_FROM first." };
  const db = await userDb(),
    { data } = await db
      .from("newsletter_subscribers")
      .select("id,email,token,lang")
      .eq("status", "pending")
      .is("asked_at", null)
      .limit(100);
  if (!data?.length) return { ok: true, message: "Everyone has been asked." };
  const e = await sendMail(data.map(confirmMail));
  if (e) return { ok: false, message: e };
  await db
    .from("newsletter_subscribers")
    .update({ asked_at: new Date().toISOString() })
    .in(
      "id",
      data.map((x) => x.id),
    );
  return { ok: true, message: `${data.length} confirmation emails sent.` };
}
export async function removeSubscriber(id: string): Promise<Result> {
  await requireAdmin();
  const { error } = await (await userDb()).from("newsletter_subscribers").delete().eq("id", id);
  return error ? { ok: false, message: error.message } : { ok: true };
}
