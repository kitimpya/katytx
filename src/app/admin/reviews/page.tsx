import Link from "next/link";
import { moderate, removeReview } from "@/app/actions/admin";
import { Act } from "@/components/dash/action";
import { Head, None, Pill } from "@/components/dash/kit";
import { TabsNav } from "@/components/dash/tabs-nav";
import { requireAdmin } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { userDb } from "@/lib/supabase/server";
export const metadata = { title: "Reviews" };
export default async function P({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const s = (await searchParams).status ?? "pending",
    db = await userDb();
  let q = db
    .from("reviews")
    .select(
      "*,businesses(name,slug),profiles(email),review_history(id,from_status,to_status,previous_body,previous_rating,created_at),review_replies(id,body,status)",
    )
    .order("created_at", { ascending: false })
    .limit(100);
  if (s === "reported") q = q.gt("report_count", 0);
  else if (s !== "all" && s !== "replies") q = q.eq("status", s);
  const { data: rep } = await db
      .from("review_replies")
      .select("id,body,status,created_at,reviews(body,rating,author_name,businesses(name,slug))")
      .eq("status", "pending")
      .order("created_at"),
    { data } = s === "replies" ? { data: [] } : await q,
    { data: reports } =
      s === "reported"
        ? await db
            .from("submissions")
            .select("review_id,message,name")
            .eq("kind", "review_report")
            .eq("status", "pending")
        : { data: [] };
  return (
    <>
      <Head title="Reviews" sub="Approve genuine reviews, good or bad. Reject only fake, abusive or off-topic ones." />
      <TabsNav
        base="/admin/reviews/"
        param="status"
        value={s}
        items={[
          ["pending", "Waiting"],
          ["reported", "Reported"],
          ["replies", `Business replies (${rep?.length ?? 0})`],
          ["approved", "Approved"],
          ["rejected", "Rejected"],
          ["spam", "Spam"],
          ["all", "All"],
        ]}
      />
      {s === "replies" ? (
        rep?.length ? (
          <ul className="space-y-3">
            {rep.map((x) => {
              const r = x.reviews as unknown as {
                body: string;
                author_name: string;
                rating: number;
                businesses: { name: string };
              };
              return (
                <li key={x.id} className="panel p-5">
                  <p className="text-sm text-muted-foreground">
                    {r.businesses.name} replying to {r.author_name} ({r.rating}/5): {r.body.slice(0, 160)}
                  </p>
                  <p className="mt-2 whitespace-pre-line">{x.body}</p>
                  <div className="mt-3 flex gap-2">
                    <Act small primary done="Reply approved" run={moderate.bind(null, "reply", x.id, "approved")}>
                      Approve
                    </Act>
                    <Act small run={moderate.bind(null, "reply", x.id, "rejected")} done="Reply rejected">
                      Reject
                    </Act>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <None>No replies are waiting.</None>
        )
      ) : data?.length ? (
        <ul className="space-y-3">
          {data.map((r) => {
            const b = r.businesses as unknown as { name: string; slug: string },
              h = r.review_history as {
                id: number;
                from_status: string;
                to_status: string;
                previous_body: string | null;
                previous_rating: number | null;
                created_at: string;
              }[];
            return (
              <li key={r.id} className="panel p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <strong className="text-navy">{r.rating}/5</strong>
                  <Link className="font-semibold text-primary underline" href={`/business/${b?.slug}/`}>
                    {b?.name}
                  </Link>
                  <Pill s={r.status} />
                  {r.report_count > 0 && (
                    <span className="text-sm font-semibold text-[#B3261E]">
                      Reported {r.report_count} time{r.report_count > 1 ? "s" : ""}
                    </span>
                  )}
                  <span className="text-sm text-muted-foreground">
                    {r.author_name} ({(r.profiles as unknown as { email: string })?.email}), {fmtDate(r.created_at)}
                  </span>
                </div>
                {r.title && <p className="mt-2 font-semibold">{r.title}</p>}
                <p className="mt-1 whitespace-pre-line">{r.body}</p>
                {reports
                  ?.filter((x) => x.review_id === r.id)
                  .map((x, i) => (
                    <p key={i} className="mt-2 rounded-lg bg-[#FFF1D0] px-3 py-2 text-sm">
                      {x.name}: {x.message}
                    </p>
                  ))}
                {h.length > 0 && (
                  <details className="mt-2 text-sm">
                    <summary className="font-semibold">History</summary>
                    <ul className="mt-1 space-y-1">
                      {h.map((x) => (
                        <li key={x.id}>
                          {fmtDate(x.created_at)}: {x.from_status} to {x.to_status}
                          {x.previous_body && <>. Before the edit: “{x.previous_body}”</>}
                          {x.previous_rating && ` (${x.previous_rating}/5)`}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  {r.status !== "approved" && (
                    <Act small primary done="Review approved" run={moderate.bind(null, "review", r.id, "approved")}>
                      Approve
                    </Act>
                  )}
                  {r.status === "approved" && r.report_count > 0 && (
                    <Act small done="Reports cleared" run={moderate.bind(null, "review", r.id, "approved")}>
                      Keep and clear reports
                    </Act>
                  )}
                  {r.status !== "rejected" && (
                    <Act small done="Rejected" run={moderate.bind(null, "review", r.id, "rejected")}>
                      Reject
                    </Act>
                  )}
                  {r.status !== "spam" && (
                    <Act small done="Marked as spam" run={moderate.bind(null, "review", r.id, "spam")}>
                      Spam
                    </Act>
                  )}
                  <Act
                    small
                    danger
                    confirm="Delete this review for good? This cannot be undone."
                    done="Deleted"
                    run={removeReview.bind(null, r.id)}
                  >
                    Delete
                  </Act>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <None>No reviews here.</None>
      )}
    </>
  );
}
