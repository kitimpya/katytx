import { Bars, Download, StateMap, Trend } from "@/components/dash/charts";
import { Bad, Card, Head, Stat } from "@/components/dash/kit";
import { ParamSelect, RangeForm } from "@/components/dash/range-form";
import { requireAdmin } from "@/lib/auth";
import { GA_ID } from "@/lib/env";
import { fmtDate, num } from "@/lib/format";
import { change, previous, span } from "@/lib/ranges";
import { userDb } from "@/lib/supabase/server";
export const metadata = { title: "Analytics" };
type B = { label: string; n: number; slug?: string; rating_count?: number };
type N = Record<string, number>;
type R = {
  traffic: N;
  daily: { d: string; views: number; visitors: number; sessions: number }[];
  channels: B[];
  referrers: B[];
  countries: B[];
  states: B[];
  cities: B[];
  geo_share: N;
  devices: B[];
  browsers: B[];
  systems: B[];
  screens: B[];
  pages: B[];
  landing: B[];
  exits: B[];
  content: Record<string, B[]>;
  business: Record<string, B[]>;
  search: {
    total: number;
    to_profile: number;
    terms: B[];
    zero: B[];
    zips: B[];
    categories: B[];
    neighborhoods: B[];
    daily: { d: string; n: number }[];
  };
  users: N;
  interactions: N;
};
const INT: [string, string][] = [
  ["phone_click", "Phone clicks"],
  ["website_click", "Website clicks"],
  ["directions_click", "Directions clicks"],
  ["booking_click", "Booking clicks"],
  ["inquiry", "Business inquiries"],
  ["contact_submit", "Contact and submission forms"],
  ["favorite_click", "Saves"],
  ["share_click", "Shares"],
  ["zip_finder", "ZIP finder uses"],
  ["county_finder", "County finder uses"],
  ["map_interaction", "Map filter uses"],
  ["distance_calc", "Distance calculations"],
  ["fuel_calc", "Fuel calculations"],
  ["prayer_settings", "Prayer settings changes"],
  ["calendar_interaction", "Calendar filter uses"],
  ["calendar_add", "Added to calendar"],
  ["apply_click", "Job apply clicks"],
];
const CON: [string, string][] = [
  ["articles", "Articles"],
  ["categories", "Categories"],
  ["zips", "ZIP codes"],
  ["neighborhoods", "Neighborhoods"],
  ["attractions", "Attractions"],
  ["restaurants", "Restaurants"],
  ["events", "Events"],
];
const BIZ: [string, string][] = [
  ["viewed", "Most viewed"],
  ["contacted", "Most contacted"],
  ["saved", "Most saved"],
  ["reviewed", "Most reviewed"],
  ["top_rated", "Highest rated (5 or more reviews)"],
  ["directions", "Directions requests"],
  ["website", "Website clicks"],
  ["categories", "Popular categories"],
];
const H = ({ id, children }: { id: string; children: React.ReactNode }) => (
  <h2 id={id} className="mt-10 mb-3 text-xl font-bold">
    {children}
  </h2>
);
export default async function P({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireAdmin();
  const sp = await searchParams,
    s = span(sp.range, sp.from, sp.to),
    pv = previous(s),
    db = await userDb(),
    a = { cat: sp.cat || null, biz: /^[0-9a-f-]{36}$/.test(sp.biz ?? "") ? sp.biz : null },
    cmp = sp.compare !== "0";
  const [x, y, { data: cats }, { data: top }] = await Promise.all([
    db.rpc("analytics_report", { d_from: s.from, d_to: s.to, ...a }),
    cmp ? db.rpc("analytics_report", { d_from: pv.from, d_to: pv.to, ...a }) : null,
    db.from("categories").select("slug,name").order("name"),
    db
      .from("businesses")
      .select("id,name")
      .or("claimed.eq.true,featured.eq.true,verified.eq.true")
      .order("name")
      .limit(300),
  ]);
  if (x.error)
    return (
      <>
        <Head title="Analytics" />
        <Bad m={`The report could not be loaded: ${x.error.message}`} />
      </>
    );
  const r = x.data as R,
    p = (y?.data ?? null) as R | null,
    t = r.traffic,
    q = p?.traffic,
    dl = (k: string) => (q ? change(t[k], q[k]) : null),
    g = r.geo_share,
    pct = (v: number) => (g.known ? `${((100 * v) / g.known).toFixed(0)}%` : "No data yet"),
    sec = `${Math.floor(t.avg_seconds / 60)}m ${Math.round(t.avg_seconds % 60)}s`,
    connected = !!process.env.SUPABASE_SECRET_KEY;
  const exp: [string, { label: string; n: number | string }[]][] = [
    ["Traffic", Object.entries(t).map(([k, v]) => ({ label: k, n: v }))],
    ["Daily page views", r.daily.map((d) => ({ label: d.d, n: d.views }))],
    ["Daily visitors", r.daily.map((d) => ({ label: d.d, n: d.visitors }))],
    ["Channels", r.channels],
    ["Referrers", r.referrers],
    ["Countries", r.countries],
    ["States", r.states],
    ["Cities", r.cities],
    ["Devices", r.devices],
    ["Browsers", r.browsers],
    ["Systems", r.systems],
    ["Screens", r.screens],
    ["Pages", r.pages],
    ["Landing pages", r.landing],
    ["Exit pages", r.exits],
    ...CON.map(([k, l]) => [l, r.content[k] ?? []] as [string, B[]]),
    ...BIZ.map(([k, l]) => [`Businesses: ${l}`, r.business[k]] as [string, B[]]),
    ["Searches", r.search.terms],
    ["Searches with no results", r.search.zero],
    ["Users", Object.entries(r.users).map(([k, v]) => ({ label: k, n: v }))],
    ["Interactions", INT.map(([k, l]) => ({ label: l, n: r.interactions[k] ?? 0 }))],
  ];
  return (
    <>
      <Head
        title="Analytics"
        sub={`${fmtDate(s.from)} to ${fmtDate(s.to)}, Katy time. Recorded on your own site, without IP addresses.`}
      >
        <Download name={`explore-katy-report-${s.from}-to-${s.to}`} sections={exp} />
      </Head>
      {!connected && (
        <div className="mb-5">
          <Bad m="Tracking is not connected. Add SUPABASE_SECRET_KEY in HCode to start recording visits. Nothing is being counted now." />
        </div>
      )}
      <RangeForm from={s.from} to={s.to}>
        <ParamSelect
          name="cat"
          label="Business category"
          options={[
            ["", "All categories"],
            ...([...new Map((cats ?? []).map((c) => [c.slug, c.name]))] as [string, string][]),
          ]}
        />
        <ParamSelect
          name="biz"
          label="Business"
          options={[["", "All businesses"], ...(top ?? []).map((b) => [b.id, b.name] as [string, string])]}
        />
      </RangeForm>
      <nav aria-label="Report sections" className="mb-5 flex flex-wrap gap-2">
        {[
          ["traffic", "Traffic"],
          ["sources", "Sources"],
          ["places", "Locations"],
          ["devices", "Devices"],
          ["content", "Content"],
          ["business", "Businesses"],
          ["search", "Site search"],
          ["users", "Users"],
          ["actions", "Interactions"],
        ].map(([k, l]) => (
          <a key={k} className="chip" href={`#${k}`}>
            {l}
          </a>
        ))}
      </nav>
      <h2 id="traffic" className="mb-3 text-xl font-bold">
        Traffic
      </h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Stat label="Page views" value={num(t.page_views)} delta={dl("page_views")} />
        <Stat label="Unique visitors" value={num(t.visitors)} delta={dl("visitors")} />
        <Stat label="Sessions" value={num(t.sessions)} delta={dl("sessions")} />
        <Stat label="Average session" value={sec} delta={dl("avg_seconds")} />
        <Stat label="Pages per session" value={t.pages_per_session} delta={dl("pages_per_session")} />
        <Stat label="Engagement rate" value={`${t.engagement_rate}%`} hint="2+ pages or 10+ seconds" />
        <Stat label="New visitors" value={num(t.new_visitors)} delta={dl("new_visitors")} />
        <Stat label="Returning visitors" value={num(t.returning_visitors)} delta={dl("returning_visitors")} />
        <Stat label="Active now" value={num(t.active_now)} hint="Last 5 minutes" />
      </div>
      <div className="mt-4">
        <Card>
          <Trend
            data={r.daily}
            series={[
              ["views", "Page views"],
              ["visitors", "Visitors"],
              ["sessions", "Sessions"],
            ]}
          />
        </Card>
      </div>
      <H id="sources">Where visitors come from</H>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Channels">
          <Bars rows={r.channels} />
        </Card>
        <Card title="Referring websites">
          <Bars rows={r.referrers} />
        </Card>
      </div>
      <H id="places">Visitor locations</H>
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="From the United States" value={pct(g.us)} />
        <Stat label="From Texas" value={pct(g.texas)} />
        <Stat label="From the Katy area" value={pct(g.katy)} hint="Based on network location, so approximate" />
      </div>
      {!g.known && (
        <p className="mb-4 rounded-lg bg-muted px-4 py-3 text-sm">
          Visitor locations are not connected. Put the domain behind Cloudflare (free) and turn on “Add visitor location
          headers” to see them.
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="U.S. states">
          <StateMap rows={r.states} />
        </Card>
        <Card title="Countries">
          <Bars rows={r.countries} />
        </Card>
        <Card title="Cities">
          <Bars rows={r.cities} />
        </Card>
      </div>
      <H id="devices">Devices</H>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card title="Device type">
          <Bars rows={r.devices} />
        </Card>
        <Card title="Browser">
          <Bars rows={r.browsers} />
        </Card>
        <Card title="Operating system">
          <Bars rows={r.systems} />
        </Card>
        <Card title="Screen size">
          <Bars rows={r.screens} />
        </Card>
      </div>
      <H id="content">Content</H>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Most viewed pages">
          <Bars rows={r.pages} base="path" />
        </Card>
        <Card title="Landing pages">
          <Bars rows={r.landing} base="path" />
        </Card>
        <Card title="Exit pages">
          <Bars rows={r.exits} base="path" />
        </Card>
        {CON.map(([k, l]) => (
          <Card key={k} title={l}>
            <Bars rows={r.content[k] ?? []} base="path" />
          </Card>
        ))}
      </div>
      <H id="business">Businesses</H>
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
        {BIZ.map(([k, l]) => (
          <Card key={k} title={l}>
            <Bars rows={r.business[k]} rating={k === "top_rated"} />
          </Card>
        ))}
      </div>
      <H id="search">Searches on your site</H>
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Searches" value={num(r.search.total)} delta={p ? change(r.search.total, p.search.total) : null} />
        <Stat
          label="Led to a business page"
          value={r.search.total ? `${((100 * r.search.to_profile) / r.search.total).toFixed(0)}%` : "No data yet"}
        />
      </div>
      <Card>
        <Trend data={r.search.daily} series={[["n", "Searches"]]} height={200} />
      </Card>
      <div className="mt-4 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Card title="Top searches">
          <Bars rows={r.search.terms} />
        </Card>
        <Card title="No results (content to add)">
          <Bars rows={r.search.zero} />
        </Card>
        <Card title="Categories">
          <Bars rows={r.search.categories} />
        </Card>
        <Card title="ZIP codes">
          <Bars rows={r.search.zips} />
        </Card>
        <Card title="Neighborhoods">
          <Bars rows={r.search.neighborhoods} />
        </Card>
      </div>
      <H id="users">Users</H>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {[
          ["total", "Total registrations"],
          ["new", "New registrations"],
          ["active", "Active users"],
          ["owners", "New business owners"],
          ["business_submissions", "Business submissions"],
          ["claims_approved", "Approved claims"],
          ["reviews", "Reviews"],
          ["events", "Event submissions"],
          ["favorites", "Saves"],
        ].map(([k, l]) => (
          <Stat
            key={k}
            label={l}
            value={num(r.users[k])}
            delta={p && k !== "total" ? change(r.users[k], p.users[k]) : null}
          />
        ))}
      </div>
      <H id="actions">Interactions</H>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {INT.map(([k, l]) => (
          <Stat
            key={k}
            label={l}
            value={num(r.interactions[k] ?? 0)}
            delta={p ? change(r.interactions[k] ?? 0, p.interactions[k] ?? 0) : null}
          />
        ))}
        <Stat
          label="Prayer times page views"
          value={num(r.pages.find((z) => z.label === "/prayer-times/")?.n ?? 0)}
          hint="When in the top 25 pages"
        />
      </div>
      <p className="panel mt-8 p-4 text-sm">
        <strong className="text-navy">Google Analytics 4:</strong>{" "}
        {GA_ID
          ? `connected (${GA_ID}). Open analytics.google.com for its reports.`
          : "not connected. It is optional. Add NEXT_PUBLIC_GA_ID in HCode to use it as well."}
      </p>
    </>
  );
}
