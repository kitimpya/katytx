import Link from "next/link";
import { Card, Head, None, Stat } from "@/components/dash/kit";
import { fmtDate, num } from "@/lib/format";
import { owned } from "@/lib/owner";
import { change, previous, span } from "@/lib/ranges";
export const metadata = { title: "Business Overview" };
export default async function P() {
  const { list, db } = await owned();
  if (!list.length)
    return (
      <>
        <Head title="Your business" />
        <None>
          You do not manage a business yet. <Link href="/claim-business/">Claim your listing</Link> or{" "}
          <Link href="/add-business/">add a new one</Link>.
        </None>
      </>
    );
  const s = span("30d"),
    pv = previous(s),
    reps = await Promise.all(
      list.slice(0, 12).map(async (b) => ({
        b,
        a: (await db.rpc("owner_report", { biz: b.id, d_from: s.from, d_to: s.to })).data as Record<
          string,
          number
        > | null,
        p: (await db.rpc("owner_report", { biz: b.id, d_from: pv.from, d_to: pv.to })).data as Record<
          string,
          number
        > | null,
      })),
    ),
    sum = (k: string, w: "a" | "p" = "a") => reps.reduce((t, r) => t + Number(r[w]?.[k] ?? 0), 0),
    act = (w: "a" | "p" = "a") => sum("website", w) + sum("phone", w) + sum("directions", w) + sum("booking", w),
    ids = list.map((b) => b.id),
    [{ data: i }, { data: r }] = await Promise.all([
      db
        .from("inquiries")
        .select("id,name,message,status,created_at")
        .in("business_id", ids)
        .order("created_at", { ascending: false })
        .limit(5),
      db
        .from("reviews")
        .select("id,rating,body,created_at,review_replies(id)")
        .in("business_id", ids)
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(5),
    ]);
  return (
    <>
      <Head title="Overview" sub="Last 30 days, all your listings together.">
        <Link className="btn btn-outline" href="/dashboard/business/analytics/">
          Full report
        </Link>
      </Head>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Profile views" value={num(sum("views"))} delta={change(sum("views"), sum("views", "p"))} />
        <Stat label="Calls, clicks and directions" value={num(act())} delta={change(act(), act("p"))} />
        <Stat label="Inquiries" value={num(sum("inquiries"))} href="/dashboard/business/inquiries/" />
        <Stat label="Saves" value={num(sum("saves"))} />
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <Card
          title="My listings"
          action={
            <Link className="text-sm font-semibold text-primary" href="/dashboard/business/list/">
              All
            </Link>
          }
        >
          <ul className="divide-y divide-border">
            {reps.map(({ b, a }) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                <Link className="font-semibold text-primary" href={`/dashboard/business/information/?business=${b.id}`}>
                  {b.name}
                </Link>
                <span className="text-sm text-muted-foreground">{num(a?.views ?? 0)} views</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Latest inquiries">
          {i?.length ? (
            <ul className="divide-y divide-border">
              {i.map((x) => (
                <li key={x.id} className="py-2.5 text-sm">
                  <strong className="text-navy">{x.name}</strong>{" "}
                  <span className="text-muted-foreground">{fmtDate(x.created_at)}</span>
                  <p className="line-clamp-2">{x.message}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">None yet.</p>
          )}
        </Card>
        <Card
          title="Latest reviews"
          action={
            <Link className="text-sm font-semibold text-primary" href="/dashboard/business/reviews/">
              Reply
            </Link>
          }
        >
          {r?.length ? (
            <ul className="divide-y divide-border">
              {r.map((x) => (
                <li key={x.id} className="py-2.5 text-sm">
                  <strong>{x.rating}/5</strong>
                  <p className="line-clamp-2">{x.body}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">None yet.</p>
          )}
        </Card>
      </div>
    </>
  );
}
