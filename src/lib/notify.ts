import "server-only";
import { z } from "zod";
import { SITE } from "@/lib/env";
import { MAIL_READY, esc, layout, sendMail } from "@/lib/mail";
import { secretDb } from "@/lib/supabase/server";
type N = { id: string; title: string; body: string | null; href: string | null; reply_to: string | null };
const one = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 150);
/**
 * Emails the notifications that the database has made. Run it with after(), so nobody waits for the email service.
 * One that fails is tried again the next time, for up to a day.
 */
export async function mailOut() {
  const db = secretDb();
  if (!MAIL_READY || !db) return;
  const { data: wait } = await db
    .from("notifications")
    .select("id")
    .is("emailed_at", null)
    .gt("created_at", new Date(Date.now() - 86400000).toISOString())
    .order("created_at")
    .limit(100);
  if (!wait?.length) return;
  // Marked first, so two requests at the same time never send the same one twice.
  const { data } = await db
    .from("notifications")
    .update({ emailed_at: new Date().toISOString() })
    .in(
      "id",
      wait.map((x) => x.id),
    )
    .is("emailed_at", null)
    .select("id,title,body,href,reply_to,profiles(email)");
  const list = ((data ?? []) as unknown as (N & { profiles: { email: string | null } | null })[]).filter(
    (n) => n.profiles?.email,
  );
  if (!list.length) return;
  const e = await sendMail(
    list.map((n) => {
      const u = SITE + (n.href ?? "/dashboard/notifications/");
      return {
        to: n.profiles!.email!,
        subject: one(n.title),
        html: layout(
          `<p style="font-size:20px;font-weight:bold;margin:0 0 12px">${esc(n.title)}</p>${n.body ? `<p style="white-space:pre-line">${esc(n.body)}</p>` : ""}<p style="margin:26px 0 0"><a href="${u}" style="background:#CF1820;color:#ffffff;padding:13px 22px;border-radius:8px;text-decoration:none;font-weight:bold">Open Explore Katy</a></p>`,
          `You get this email because of your account at explorekatytx.com. <a href="${SITE}/dashboard/profile/" style="color:#5C5A57">Choose what you hear about</a>.`,
        ),
        text: [n.title, n.body, u].filter(Boolean).join("\n\n"),
        ...(z.email().safeParse(n.reply_to).success ? { replyTo: n.reply_to! } : {}),
      };
    }),
  );
  if (e) {
    console.error("Notification email:", e);
    await db
      .from("notifications")
      .update({ emailed_at: null })
      .in(
        "id",
        list.map((n) => n.id),
      );
  }
}
