import { CalendarDays, Heart, Inbox, Star } from "lucide-react";
import Link from "@/components/dash/link";
import { Bad, Card, Hero, Stat } from "@/components/dash/kit";
import { requireUser } from "@/lib/auth";
import { fmtDate, num } from "@/lib/format";
import { named } from "@/lib/saved";
import { userDb } from "@/lib/supabase/server";
export default async function P({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const me = await requireUser(),
    sp = await searchParams,
    db = await userDb(),
    c = (t: string) => db.from(t).select("*", { count: "exact", head: true }).eq("user_id", me.id),
    [f, r, s, h, n, { data: ev }] = await Promise.all([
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
      db.from("favorites").select("item_id").eq("user_id", me.id).eq("item_type", "event").limit(100),
    ]),
    [v, { data: next }] = await Promise.all([
      named(
        (h.data ?? []).map((x) => ({ id: x.item_id, item_id: x.item_id, item_type: x.item_type, at: x.viewed_at })),
      ),
      ev?.length
        ? db
            .from("event_occurrences")
            .select("starts_at,events!inner(title,slug,status)")
            .in(
              "event_id",
              ev.map((x) => x.item_id),
            )
            .eq("events.status", "published")
            .gt("starts_at", new Date().toISOString())
            .order("starts_at")
            .limit(1)
            .maybeSingle()
        : { data: null },
    ]);
  return (
    <>
      {sp.error === "admin" && (
        <div className="mb-4">
          <Bad m="That page is for administrators only." />
        </div>
      )}
      {sp.notice === "password" && (
        <p role="status" className="mb-4 rounded-lg bg-[#E5F3E9] px-4 py-3 font-semibold text-ok">
          Your password has been changed.
        </p>
      )}
      <div className="grid gap-4 xl:grid-cols-[1.15fr_1fr]">
        <Hero
          image={
            me.avatar ? (
              <img src={me.avatar} alt="" className="size-full object-cover" />
            ) : (
              <img src="/brand/explore-katy-mark.svg" alt="" className="h-40 w-auto p-3" />
            )
          }
          tags={["Member", me.email]}
          first="Hello,"
          second={me.name.split(" ")[0]}
          line="Your saved places, reviews and submissions in one place."
        >
          <Link href="/dashboard/favorites/" className="btn bg-navy text-white hover:bg-black">
            <Heart className="size-4" aria-hidden />
            My favorites
          </Link>
          <Link href="/submit-event/" className="btn btn-outline">
            Submit an event
          </Link>
        </Hero>
        <div className="grid grid-cols-2 gap-4">
          <Stat
            label="Saved"
            value={num(f.count ?? 0)}
            hint="Places and events"
            icon={Heart}
            href="/dashboard/favorites/"
          />
          <Stat
            label="Reviews"
            value={num(r.count ?? 0)}
            hint="Written by you"
            icon={Star}
            href="/dashboard/reviews/"
          />
          <Stat
            label="Submissions"
            value={num(s.count ?? 0)}
            hint="Reports and requests"
            icon={Inbox}
            tone="cream"
            href="/dashboard/submissions/"
          />
          <Stat
            label="Next event you saved"
            value={next ? fmtDate(next.starts_at, { month: "short", day: "numeric" }) : "None"}
            hint={next ? (next.events as unknown as { title: string }).title : "Browse the calendar"}
            icon={CalendarDays}
            tone="dark"
            href={next ? `/events/${(next.events as unknown as { slug: string }).slug}/` : "/events/"}
          />
        </div>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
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
