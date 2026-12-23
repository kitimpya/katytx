import Link from "@/components/dash/link";
import { clearHistory } from "@/app/actions/member";
import { Act } from "@/components/dash/action";
import { Head, None } from "@/components/dash/kit";
import { requireUser } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { named } from "@/lib/saved";
import { userDb } from "@/lib/supabase/server";
export const metadata = { title: "Recently Viewed" };
export default async function P() {
  const me = await requireUser(),
    { data } = await (
      await userDb()
    )
      .from("visitor_history")
      .select("*")
      .eq("user_id", me.id)
      .order("viewed_at", { ascending: false })
      .limit(60),
    l = await named(
      (data ?? []).map((x) => ({ id: x.item_id, item_id: x.item_id, item_type: x.item_type, at: x.viewed_at })),
    );
  return (
    <>
      <Head title="Recently Viewed" sub="Only you can see this.">
        {l.length > 0 && (
          <Act confirm="Clear your viewing history?" done="History cleared" run={clearHistory}>
            Clear history
          </Act>
        )}
      </Head>
      {l.length ? (
        <ul className="panel divide-y divide-border">
          {l.map((x) => (
            <li key={x.item_id} className="flex justify-between gap-4 px-5 py-3.5">
              <div>
                <Link className="font-bold text-primary" href={x.href}>
                  {x.name}
                </Link>
                <p className="text-sm text-muted-foreground">{x.sub}</p>
              </div>
              <span className="text-sm text-muted-foreground">{fmtDate(x.at)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <None>Nothing here yet.</None>
      )}
    </>
  );
}
