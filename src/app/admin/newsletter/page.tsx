import { NewsletterAdmin } from "@/components/dash/newsletter-admin";
import { Head, Stat } from "@/components/dash/kit";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { MAIL_READY } from "@/lib/mail";
import { userDb } from "@/lib/supabase/server";
export const metadata = { title: "Newsletter" };
export default async function P() {
  await requireAdmin();
  const db = await userDb(),
    n = (s: string) =>
      db
        .from("newsletter_subscribers")
        .select("*", { count: "exact", head: true })
        .eq("status", s)
        .then((r) => r.count ?? 0),
    [on, wait, off, { data: subs }, { data: issues }, s] = await Promise.all([
      n("confirmed"),
      n("pending"),
      n("unsubscribed"),
      db
        .from("newsletter_subscribers")
        .select("id,email,lang,status,created_at")
        .order("created_at", { ascending: false })
        .limit(100),
      db
        .from("newsletter_issues")
        .select("id,subject,body_html,status,sent_at,created_at,newsletter_sends(count)")
        .order("created_at", { ascending: false })
        .limit(50),
      getSettings(),
    ]);
  return (
    <>
      <Head title="Newsletter" sub="Only people who confirmed their email get the newsletter.">
        <a className="btn btn-outline" href="/api/admin/newsletter/" download>
          Download subscribers
        </a>
      </Head>
      {!MAIL_READY && (
        <p className="mb-5 rounded-lg bg-[#FFF4DC] px-4 py-3 text-[#5C3A00]">
          <strong>Email is not connected.</strong> Sign-ups are saved. To send, add RESEND_API_KEY and NEWSLETTER_FROM
          to the environment variables.
        </p>
      )}
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Stat label="Subscribers" value={on} />
        <Stat label="Waiting to confirm" value={wait} />
        <Stat label="Unsubscribed" value={off} />
      </div>
      <NewsletterAdmin
        address={s.newsletter?.address ?? ""}
        subs={subs ?? []}
        issues={(issues ?? []).map(({ newsletter_sends: c, ...i }) => ({
          ...i,
          sent: (c as { count: number }[])[0]?.count ?? 0,
        }))}
      />
    </>
  );
}
