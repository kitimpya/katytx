import { CalendarPlus, ChartColumn, ChevronRight, Eye, PenLine, Store, Users } from "lucide-react";
import Link from "@/components/dash/link";
import { Trend } from "@/components/dash/charts";
import { Card, Figures, Pill, Stat } from "@/components/dash/kit";
import { adminOverview, requireAdmin } from "@/lib/auth";
import { fmtDate, num } from "@/lib/format";
import { span } from "@/lib/ranges";
import { userDb } from "@/lib/supabase/server";
/** Work that waits for an administrator: figure, one, many, address. */
const TODO: [string, string, string, string][] = [
  ["pending_submissions", "submission", "submissions", "/admin/submissions/"],
  ["pending_reviews", "review to approve", "reviews to approve", "/admin/reviews/"],
  ["pending_replies", "reply from a business", "replies from businesses", "/admin/reviews/?status=replies"],
  ["pending_claims", "ownership claim", "ownership claims", "/admin/claims/"],
  ["pending_businesses", "new business to check", "new businesses to check", "/admin/businesses/?status=pending"],
];
const QUALITY: [string, string][] = [
  ["address", "Street address"],
  ["website", "Website"],
  ["phone", "Phone number"],
  ["hours", "Opening hours"],
  ["photos", "Photo"],
  ["verified", "Checked by us"],
];
const MORE: [string, string, string][] = [
  ["claimed_businesses", "Claimed listings", "/admin/claims/"],
  ["featured_businesses", "Featured listings", "/admin/settings/"],
  ["business_owners", "Business owners", "/admin/users/?role=business_owner"],
  ["total_reviews", "Reviews", "/admin/reviews/?status=all"],
  ["upcoming_events", "Upcoming events", "/admin/events/"],
  ["published_articles", "Articles", "/admin/articles/"],
];
export default async function P() {
  const me = await requireAdmin(),
    db = await userDb(),
    range = span("30d"),
    [o, { data: dp }, { data: rep }, { data: next }, { data: u }, { data: c }, { data: b }] = await Promise.all([
      adminOverview(),
      db.rpc("directory_progress"),
      db.rpc("analytics_report", { d_from: range.from, d_to: range.to }),
      db
        .from("event_occurrences")
        .select("starts_at,events!inner(id,title,status)")
        .eq("events.status", "published")
        .gt("starts_at", new Date().toISOString())
        .order("starts_at")
        .limit(1)
        .maybeSingle(),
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
  const v = (k: string) => num(o[k] ?? 0),
    d = (dp ?? {}) as Record<string, number>,
    all = d.listings ?? 0,
    pct = (k: string) => (all ? Math.round((100 * (d[k] ?? 0)) / all) : 0),
    t = (rep as { traffic?: Record<string, number>; daily?: { d: string; visitors: number }[] } | null) ?? {},
    todo = TODO.filter(([k]) => o[k]),
    waiting = todo.reduce((a, [k]) => a + o[k], 0),
    ev = next?.events as unknown as { id: string; title: string } | undefined,
    all_ = (href: string) => (
      <Link className="text-sm font-semibold text-primary hover:underline" href={href}>
        See all
      </Link>
    );
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1>Hello, {me.name.split(" ")[0]}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {fmtDate(new Date().toISOString())}.{" "}
            {ev ? (
              <>
                Next event:{" "}
                <Link className="font-medium text-navy hover:underline" href={`/admin/events/${ev.id}/`}>
                  {ev.title}, {short(next!.starts_at)}
                </Link>
              </>
            ) : (
              "No events are coming up."
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/events/new/" className="btn btn-outline">
            <CalendarPlus className="size-4" aria-hidden />
            Add event
          </Link>
          <Link href="/admin/articles/new/" className="btn btn-outline">
            <PenLine className="size-4" aria-hidden />
            Write article
          </Link>
        </div>
      </div>
      <Figures>
        <Stat
          label="Visitors"
          value={num(t.traffic?.visitors ?? 0)}
          hint="Last 30 days"
          icon={ChartColumn}
          href="/admin/analytics/"
        />
        <Stat
          label="Page views"
          value={num(t.traffic?.page_views ?? 0)}
          hint="Last 30 days"
          icon={Eye}
          href="/admin/analytics/"
        />
        <Stat
          label="Live listings"
          value={v("published_businesses")}
          hint={`${v("claimed_businesses")} claimed by owners`}
          icon={Store}
          href="/admin/businesses/?status=published"
        />
        <Stat
          label="Members"
          value={v("registered_users")}
          hint={`${v("business_owners")} ${o.business_owners === 1 ? "runs" : "run"} a business`}
          icon={Users}
          href="/admin/users/"
        />
      </Figures>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_1.6fr]">
        <section className="panel overflow-hidden">
          <div className="flex items-baseline justify-between px-5 pt-4 pb-2">
            <h2 className="text-base">Needs your decision</h2>
            <span className="text-sm font-semibold text-muted-foreground tabular-nums">{num(waiting)}</span>
          </div>
          {todo.length ? (
            <ul className="divide-y divide-border border-t border-border">
              {todo.map(([k, one, many, href]) => (
                <li key={k}>
                  <Link href={href} className="group flex items-center gap-4 px-5 py-3.5 hover:bg-muted">
                    <span className="min-w-8 text-2xl font-bold text-primary tabular-nums">{o[k]}</span>
                    <span className="flex-1 text-sm font-medium">{o[k] === 1 ? one : many}</span>
                    <ChevronRight className="size-4 text-muted-foreground group-hover:text-navy" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="border-t border-border px-5 py-8 text-sm text-muted-foreground">
              Nothing is waiting. New reviews, claims and submissions appear here.
            </p>
          )}
        </section>
        <Card title="Visitors each day" action={all_("/admin/analytics/")}>
          <Trend data={t.daily ?? []} series={[["visitors", "Visitors"]]} height={210} group={false} />
        </Card>
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Card title="How complete are the listings?" action={all_("/admin/businesses/")}>
          <ul className="space-y-3.5 pt-1">
            {QUALITY.map(([k, l]) => (
              <li key={k} className="grid grid-cols-[8.5rem_1fr_3rem] items-center gap-3 text-sm">
                <span className="font-medium">{l}</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <span className="block h-full rounded-full bg-navy" style={{ width: `${pct(k)}%` }} />
                </span>
                <span className="text-right font-semibold text-navy tabular-nums">{pct(k)}%</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Also on the site">
          <ul className="divide-y divide-border">
            {MORE.map(([k, l, h]) => (
              <li key={k}>
                <Link href={h} className="flex items-baseline justify-between gap-2 py-2 text-sm hover:text-primary">
                  <span>{l}</span>
                  <span className="font-semibold text-navy tabular-nums">{v(k)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Card title="New members" action={all_("/admin/users/")}>
          <ul className="divide-y divide-border">
            {(u ?? []).map((x) =>
              row(x.id, <span className="font-medium text-navy">{x.full_name || x.email}</span>, short(x.created_at)),
            )}
          </ul>
        </Card>
        <Card title="Ownership claims" action={all_("/admin/claims/?status=all")}>
          <ul className="divide-y divide-border">
            {(c ?? []).map((x) =>
              row(
                x.id,
                <>
                  <span className="font-medium text-navy">{(x.businesses as unknown as { name: string })?.name}</span>
                  <span className="text-muted-foreground">, {x.contact_name}</span>
                </>,
                <Pill s={x.status} />,
              ),
            )}
          </ul>
          {!c?.length && <p className="text-sm text-muted-foreground">No claims yet.</p>}
        </Card>
        <Card title="Newest listings" action={all_("/admin/businesses/")}>
          <ul className="divide-y divide-border">
            {(b ?? []).map((x) =>
              row(
                x.id,
                <Link className="font-medium text-navy hover:text-primary" href={`/admin/businesses/${x.id}/`}>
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
