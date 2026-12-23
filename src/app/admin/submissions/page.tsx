import Link from "@/components/dash/link";
import { bulkAction, decideSubmission } from "@/app/actions/admin";
import { Act } from "@/components/dash/action";
import { Card, Head, None, Pill } from "@/components/dash/kit";
import { TabsNav } from "@/components/dash/tabs-nav";
import { requireAdmin } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { userDb } from "@/lib/supabase/server";
export const metadata = { title: "Submissions" };
const K: Record<string, string> = {
  contact: "Contact message",
  problem_report: "Mistake report",
  business_change: "Change request",
  listing_removal: "Removal request",
  review_report: "Review report",
};
export default async function P({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const s = (await searchParams).status ?? "pending",
    db = await userDb(),
    Q = db
      .from("submissions")
      .select("*,businesses(id,name,phone,website,opening_status)")
      .order("created_at", { ascending: false })
      .limit(150),
    [{ data }, ...pend] = await Promise.all([
      s === "all" ? Q : s === "pending" ? Q.eq("status", "pending") : Q.neq("status", "pending"),
      db.from("businesses").select("id,name,created_at").eq("status", "pending").limit(100),
      db.from("events").select("id,title,created_at").eq("status", "pending").limit(100),
      db.from("jobs").select("id,title,created_at").eq("status", "pending").limit(100),
      db.from("deals").select("id,title,created_at").eq("status", "pending").limit(100),
    ]);
  return (
    <>
      <Head title="Submissions" sub="Everything visitors and owners have sent in." />
      <TabsNav
        base="/admin/submissions/"
        param="status"
        value={s}
        items={[
          ["pending", "Waiting"],
          ["done", "Decided"],
          ["all", "All"],
        ]}
      />
      {s === "pending" && (
        <div className="mb-6 grid gap-4 lg:grid-cols-2">
          {(["businesses", "events", "jobs", "deals"] as const).map((k, i) => {
            const l = (pend[i].data ?? []) as { id: string; name?: string; title?: string; created_at: string }[];
            return l.length ? (
              <Card key={k} title={`New ${k} (${l.length})`}>
                <ul className="divide-y divide-border">
                  {l.map((x) => (
                    <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                      <span>
                        <Link className="font-semibold text-primary underline" href={`/admin/${k}/${x.id}/`}>
                          {x.name ?? x.title}
                        </Link>{" "}
                        <span className="text-muted-foreground">
                          {fmtDate(x.created_at, { month: "short", day: "numeric" })}
                        </span>
                      </span>
                      <span className="flex gap-2">
                        <Act small primary done="Published" run={bulkAction.bind(null, k, [x.id], "status:published")}>
                          Approve
                        </Act>
                        <Act
                          small
                          done="Rejected"
                          confirm={`Reject “${x.name ?? x.title}”?`}
                          run={bulkAction.bind(null, k, [x.id], "status:rejected")}
                        >
                          Reject
                        </Act>
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            ) : null;
          })}
        </div>
      )}
      {data?.length ? (
        <ul className="space-y-3">
          {data.map((x) => {
            const b = x.businesses as unknown as Record<string, string> | null,
              p = x.payload as Record<string, unknown>;
            return (
              <li key={x.id} className="panel p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <strong className="text-navy">{K[x.kind]}</strong>
                  <Pill s={x.status} />
                  {b && (
                    <Link className="font-semibold text-primary underline" href={`/admin/businesses/${b.id}/`}>
                      {b.name}
                    </Link>
                  )}
                  <span className="text-sm text-muted-foreground">
                    {[x.name, x.email].filter(Boolean).join(", ") || "Guest"}, {fmtDate(x.created_at)}
                  </span>
                </div>
                {x.page_url && <p className="mt-2 text-sm">About: {x.page_url}</p>}
                <p className="mt-2 whitespace-pre-line">{x.message}</p>
                {Object.keys(p).length > 0 && (
                  <table className="mt-3 text-sm">
                    <tbody>
                      {Object.entries(p).map(([k, v]) => (
                        <tr key={k}>
                          <th className="py-1 pr-4 text-left font-medium text-muted-foreground">
                            {k.replace(/_/g, " ")}
                          </th>
                          <td className="pr-4 text-muted-foreground line-through">{b?.[k] ?? ""}</td>
                          <td className="font-semibold">{String(v) || "(removed)"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {x.admin_note && <p className="mt-2 text-sm">Note: {x.admin_note}</p>}
                {x.status === "pending" && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {["business_change", "listing_removal"].includes(x.kind) ? (
                      <>
                        <Act
                          primary
                          done="Applied"
                          confirm={
                            x.kind === "listing_removal"
                              ? "Take this listing off the site? It will be archived, not deleted."
                              : "Apply these changes to the listing?"
                          }
                          run={decideSubmission.bind(null, x.id, true)}
                        >
                          Approve
                        </Act>
                        <Act note="Reason" done="Rejected" run={decideSubmission.bind(null, x.id, false)}>
                          Reject
                        </Act>
                      </>
                    ) : (
                      <>
                        <Act primary done="Marked as resolved" run={decideSubmission.bind(null, x.id, true)}>
                          Mark resolved
                        </Act>
                        {x.kind === "review_report" && (
                          <Link className="btn btn-outline" href="/admin/reviews/?status=reported">
                            Open review
                          </Link>
                        )}
                        {x.email && (
                          <a className="btn btn-outline" href={`mailto:${x.email}`}>
                            Reply by email
                          </a>
                        )}
                        <Act run={decideSubmission.bind(null, x.id, false)} done="Dismissed">
                          Dismiss
                        </Act>
                      </>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <None>Nothing {s === "pending" ? "is waiting" : "here"}.</None>
      )}
    </>
  );
}
