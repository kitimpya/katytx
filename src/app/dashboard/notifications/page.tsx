import Link from "@/components/dash/link";
import { markNotifications } from "@/app/actions/shared";
import { Act } from "@/components/dash/action";
import { Head, None } from "@/components/dash/kit";
import { requireUser } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { userDb } from "@/lib/supabase/server";
export const metadata = { title: "Notifications" };
export default async function P() {
  const me = await requireUser(),
    { data } = await (
      await userDb()
    )
      .from("notifications")
      .select("*")
      .eq("user_id", me.id)
      .order("created_at", { ascending: false })
      .limit(100);
  return (
    <>
      <Head
        title="Notifications"
        sub={
          <>
            Choose what you hear about in{" "}
            <Link className="text-primary underline" href="/dashboard/profile/">
              Profile Settings
            </Link>
            .
          </>
        }
      >
        {data?.some((x) => !x.read_at) && (
          <Act done="All marked as read" run={markNotifications.bind(null, undefined)}>
            Mark all as read
          </Act>
        )}
      </Head>
      {data?.length ? (
        <ul className="panel divide-y divide-border">
          {data.map((x) => (
            <li key={x.id} className={`px-5 py-4 ${x.read_at ? "" : "bg-secondary"}`}>
              <Link className="font-bold text-primary" href={x.href ?? "/dashboard/"}>
                {x.title}
              </Link>
              {!x.read_at && <span className="ml-2 text-xs font-bold text-teal-dark">New</span>}
              {x.body && <p className="text-sm">{x.body}</p>}
              <p className="text-sm text-muted-foreground">{fmtDate(x.created_at)}</p>
            </li>
          ))}
        </ul>
      ) : (
        <None>No notifications yet.</None>
      )}
    </>
  );
}
