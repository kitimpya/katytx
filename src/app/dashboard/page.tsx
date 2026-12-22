import Link from "next/link";
import { Card, Head, Stat, Bad } from "@/components/dash/kit";
import { requireUser } from "@/lib/auth";
import { fmtDate, num } from "@/lib/format";
import { named } from "@/lib/saved";
import { userDb } from "@/lib/supabase/server";
export default async function P({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const me = await requireUser(),
    sp = await searchParams,
    db = await userDb(),
    c = (t: string) => db.from(t).select("*", { count: "exact", head: true }).eq("user_id", me.id),
    [f, r, s, h, n] = await Promise.all([
      c("favorites"),
      c("reviews"),
      c("submissions"),
      db
        .from("visitor_history")
        .select("item_type,item_id,viewed_at")
        .eq("user_id", me.id)
        .order("viewed_at", { ascending: false })
        .limit(6),
      db
        .from("notifications")
        .select("id,title,body,href,created_at")
        .eq("user_id", me.id)
        .order("created_at", { ascending: false })
        .limit(5),
    ]),
    v = await named(
      (h.data ?? []).map((x) => ({ id: x.item_id, item_id: x.item_id, item_type: x.item_type, at: x.viewed_at })),
    );
  return (
    <>
      <Head title={`Hello, ${me.name.split(" ")[0]}`} />
      {sp.error === "admin" && (
        <div className="mb-4">
          <Bad m="That page is for administrators only." />
        </div>
      )}
      {sp.notice === "password" && (
        <p role="status" className="mb-4 rounded-lg bg-accent px-4 py-3 font-semibold text-teal-dark">
          Your password has been changed.
        </p>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Saved places and events" value={num(f.count ?? 0)} href="/dashboard/favorites/" />
        <Stat label="Reviews written" value={num(r.count ?? 0)} href="/dashboard/reviews/" />
        <Stat label="Reports and requests" value={num(s.count ?? 0)} href="/dashboard/submissions/" />
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <Card title="Recently viewed">
          {v.length ? (
            <ul className="divide-y divide-border">
              {v.map((x) => (
                <li key={x.item_id} className="py-2.5">
                  <Link className="font-semibold text-primary" href={x.href}>
                    {x.name}
                  </Link>
                  <span className="block text-sm text-muted-foreground">{x.sub}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Places you open will show here.{" "}
              <Link className="font-semibold text-primary underline" href="/things-to-do/">
                Start exploring
              </Link>
            </p>
          )}
        </Card>
        <Card title="Notifications">
          {n.data?.length ? (
            <ul className="divide-y divide-border">
              {n.data.map((x) => (
                <li key={x.id} className="py-2.5">
                  <Link className="font-semibold text-primary" href={x.href ?? "/dashboard/notifications/"}>
                    {x.title}
                  </Link>
                  <span className="block text-sm text-muted-foreground">{fmtDate(x.created_at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Nothing yet.</p>
          )}
        </Card>
      </div>
    </>
  );
}
