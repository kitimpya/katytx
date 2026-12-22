import Link from "next/link";
import { Card, Head, Pill, Stat } from "@/components/dash/kit";
import { requireAdmin } from "@/lib/auth";
import { fmtDate, num } from "@/lib/format";
import { userDb } from "@/lib/supabase/server";
const L: [string, string, string][] = [
  ["total_businesses", "Total businesses", "/admin/businesses/"],
  ["published_businesses", "Published", "/admin/businesses/?status=published"],
  ["pending_businesses", "Pending businesses", "/admin/businesses/?status=pending"],
  ["verified_businesses", "Verified", "/admin/businesses/"],
  ["claimed_businesses", "Claimed", "/admin/claims/"],
  ["featured_businesses", "Featured", "/admin/settings/"],
  ["registered_users", "Registered users", "/admin/users/"],
  ["business_owners", "Business owners", "/admin/users/?role=business_owner"],
  ["total_reviews", "Total reviews", "/admin/reviews/?status=all"],
  ["pending_reviews", "Pending reviews", "/admin/reviews/"],
  ["upcoming_events", "Upcoming events", "/admin/events/"],
  ["published_articles", "Published articles", "/admin/articles/"],
  ["pending_submissions", "Pending submissions", "/admin/submissions/"],
];
export default async function P() {
  await requireAdmin();
  const db = await userDb(),
    [{ data: o }, { data: u }, { data: c }, { data: b }] = await Promise.all([
      db.rpc("admin_overview"),
      db.from("profiles").select("id,full_name,email,created_at").order("created_at", { ascending: false }).limit(6),
      db
        .from("business_claims")
        .select("id,contact_name,status,created_at,businesses(name)")
        .order("created_at", { ascending: false })
        .limit(6),
      db.from("businesses").select("id,name,status,created_at").order("created_at", { ascending: false }).limit(6),
    ]);
  const row = (k: string, a: React.ReactNode, x: React.ReactNode) => (
      <li key={k} className="flex items-center justify-between gap-3 py-2.5 text-sm">
        <span className="min-w-0 truncate">{a}</span>
        <span className="shrink-0 text-muted-foreground">{x}</span>
      </li>
    ),
    short = (d: string) => fmtDate(d, { month: "short", day: "numeric" });
  return (
    <>
      <Head title="Dashboard" sub="Live figures from your database.">
        <Link href="/admin/businesses/new/" className="btn btn-primary">
          Add business
        </Link>
        <Link href="/admin/articles/new/" className="btn btn-outline">
          Write article
        </Link>
      </Head>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-5">
        {L.map(([k, l, h]) => (
          <Stat key={k} label={l} value={num((o as Record<string, number>)?.[k] ?? 0)} href={h} />
        ))}
      </div>
      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <Card title="Recent registrations">
          <ul className="divide-y divide-border">
            {(u ?? []).map((x) =>
              row(x.id, <strong className="text-navy">{x.full_name || x.email}</strong>, short(x.created_at)),
            )}
          </ul>
        </Card>
        <Card
          title="Recent business claims"
          action={
            <Link className="text-sm font-semibold text-primary" href="/admin/claims/">
              All
            </Link>
          }
        >
          <ul className="divide-y divide-border">
            {(c ?? []).map((x) =>
              row(
                x.id,
                <>
                  <strong className="text-navy">{(x.businesses as unknown as { name: string })?.name}</strong>,{" "}
                  {x.contact_name}
                </>,
                <Pill s={x.status} />,
              ),
            )}
          </ul>
          {!c?.length && <p className="text-sm text-muted-foreground">No claims yet.</p>}
        </Card>
        <Card title="Recently added listings">
          <ul className="divide-y divide-border">
            {(b ?? []).map((x) =>
              row(
                x.id,
                <Link className="font-semibold text-primary" href={`/admin/businesses/${x.id}/`}>
                  {x.name}
                </Link>,
                <Pill s={x.status} />,
              ),
            )}
          </ul>
        </Card>
      </div>
    </>
  );
}
