import {
  BadgeCheck,
  CalendarPlus,
  Camera,
  ChartColumn,
  Clock,
  Globe,
  Inbox,
  MapPin,
  PenLine,
  Phone,
  Store,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { Card, Hero, Pill, Stat, Steps } from "@/components/dash/kit";
import { requireAdmin } from "@/lib/auth";
import { fmtDate, num } from "@/lib/format";
import { span } from "@/lib/ranges";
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
  const me = await requireAdmin(),
    db = await userDb(),
    range = span("30d"),
    [{ data: o }, { data: dp }, { data: rep }, { data: next }, { data: u }, { data: c }, { data: b }] =
      await Promise.all([
        db.rpc("admin_overview"),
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
  const n = (o ?? {}) as Record<string, number>,
    v = (k: string) => num(n[k] ?? 0),
    d = (dp ?? {}) as Record<string, number>,
    all = d.listings ?? 0,
    pct = (k: string) => (all ? Math.round((100 * (d[k] ?? 0)) / all) : 0),
    step = (label: string, k: string, icon: LucideIcon) => ({
      label,
      icon,
      sub: `${pct(k)}% of listings`,
      done: all > 0 && pct(k) >= 90,
      href: "/admin/businesses/",
    }),
    steps = [
      {
        label: "Listings",
        icon: Store,
        sub: `${num(all)} live`,
        done: all > 0,
        href: "/admin/businesses/?status=published",
      },
      step("Addresses", "address", MapPin),
      step("Websites", "website", Globe),
      step("Phone numbers", "phone", Phone),
      step("Opening hours", "hours", Clock),
      step("Photos", "photos", Camera),
      step("Verified", "verified", BadgeCheck),
    ],
    t = (rep as { traffic?: Record<string, number>; daily?: { visitors: number }[] } | null) ?? {},
    waiting = [
      "pending_businesses",
      "pending_reviews",
      "pending_replies",
      "pending_claims",
      "pending_submissions",
    ].reduce((a, k) => a + (n[k] ?? 0), 0),
    ev = next?.events as unknown as { id: string; title: string } | undefined;
  return (
    <>
      <div className="grid gap-4 xl:grid-cols-[1.15fr_1fr]">
        <Hero
          image={<img src="/brand/explore-katy-mark.svg" alt="" className="h-40 w-auto p-3" />}
          tags={[
            me.roles.includes("super_admin") ? "Super administrator" : "Administrator",
            fmtDate(new Date().toISOString()),
          ]}
          first={`Hello, ${me.name.split(" ")[0]}`}
          second="Explore Katy"
          line={`${v("published_businesses")} live listings. ${v("registered_users")} members. ${v("published_articles")} guides.`}
        >
          <Link href="/admin/articles/new/" className="btn bg-navy text-white hover:bg-black">
            <PenLine className="size-4" aria-hidden />
            Write article
          </Link>
          <Link href="/admin/events/new/" className="btn btn-outline">
            Add event
          </Link>
          <Link href="/admin/import/" className="btn btn-outline">
            Import CSV
          </Link>
        </Hero>
        <div className="grid grid-cols-2 gap-4">
          <Stat
            label="Visitors, 30 days"
            value={num(t.traffic?.visitors ?? 0)}
            hint={`${num(t.traffic?.page_views ?? 0)} page views`}
            icon={ChartColumn}
            bars={(t.daily ?? []).slice(-7).map((x) => Number(x.visitors))}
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
            label="Waiting for you"
            value={num(waiting)}
            hint={waiting ? "Reviews, claims and submissions" : "Nothing to approve"}
            icon={Inbox}
            tone="cream"
            href="/admin/submissions/"
          />
          <Stat
            label="Next event"
            value={next ? fmtDate(next.starts_at, { month: "short", day: "numeric" }) : "None"}
            hint={ev?.title ?? "Add one to fill the calendar"}
            icon={CalendarPlus}
            tone="dark"
            href={ev ? `/admin/events/${ev.id}/` : "/admin/events/new/"}
          />
        </div>
      </div>
      <div className="mt-4">
        <Steps
          title="Directory progress"
          tag="Goal: 90% for each step"
          side={`${steps.filter((x) => x.done).length} of ${steps.length} done`}
          steps={steps}
        />
      </div>
      <ul
        className="mt-4 grid grid-cols-2 gap-x-6 rounded-[1.75rem] bg-white px-5 py-3 sm:grid-cols-3 lg:grid-cols-5"
        aria-label="All figures"
      >
        {L.map(([k, l, h]) => (
          <li key={k}>
            <Link href={h} className="flex items-baseline justify-between gap-2 py-2 text-sm hover:underline">
              <span className="text-muted-foreground">{l}</span>
              <span className="font-semibold text-navy tabular-nums">{v(k)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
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
