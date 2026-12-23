import Link from "@/components/dash/link";
import { addClaimInfo, deletePending } from "@/app/actions/member";
import { Act } from "@/components/dash/action";
import { Card, Head, None, Pill } from "@/components/dash/kit";
import { requireUser } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { userDb } from "@/lib/supabase/server";
export const metadata = { title: "My Submissions" };
const K: Record<string, string> = {
  contact: "Message to us",
  problem_report: "Mistake report",
  business_change: "Listing change request",
  listing_removal: "Listing removal request",
  review_report: "Review report",
};
export default async function P() {
  const me = await requireUser(),
    db = await userDb(),
    by = (t: string, c: string) =>
      db.from(t).select(c).eq("submitted_by", me.id).order("created_at", { ascending: false }),
    [b, e, j, c, s] = await Promise.all([
      by("businesses", "id,name,slug,status,created_at"),
      by("events", "id,title,slug,status,created_at"),
      by("jobs", "id,title,slug,status,created_at"),
      db
        .from("business_claims")
        .select("id,status,admin_note,created_at,businesses(name)")
        .eq("user_id", me.id)
        .order("created_at", { ascending: false }),
      db
        .from("submissions")
        .select("id,kind,status,admin_note,message,created_at,businesses(name)")
        .eq("user_id", me.id)
        .order("created_at", { ascending: false }),
    ]);
  type X = { id: string; name?: string; title?: string; slug: string; status: string; created_at: string };
  const L = (t: string, d: unknown, base: string) => {
      const l = (d ?? []) as X[];
      return l.length ? (
        <Card title={t}>
          <ul className="divide-y divide-border">
            {l.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span>
                  {x.status === "published" ? (
                    <Link className="font-semibold text-primary underline" href={`${base}${x.slug}/`}>
                      {x.name ?? x.title}
                    </Link>
                  ) : (
                    <strong className="text-navy">{x.name ?? x.title}</strong>
                  )}
                  <span className="block text-sm text-muted-foreground">{fmtDate(x.created_at)}</span>
                </span>
                <span className="flex items-center gap-2">
                  <Pill s={x.status} />
                  {base === "/events/" && x.status === "pending" && (
                    <Act
                      small
                      danger
                      confirm="Withdraw this event?"
                      done="Withdrawn"
                      run={deletePending.bind(null, "events", x.id)}
                    >
                      Withdraw
                    </Act>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null;
    },
    none = ![b, e, j, c, s].some((x) => x.data?.length);
  return (
    <>
      <Head title="My Submissions">
        <Link className="btn btn-outline" href="/submit-event/">
          Submit event
        </Link>
        <Link className="btn btn-outline" href="/add-business/">
          Suggest business
        </Link>
        <Link className="btn btn-outline" href="/dashboard/submit-job/">
          Post a job
        </Link>
      </Head>
      {none ? (
        <None>You have not sent us anything yet.</None>
      ) : (
        <div className="space-y-4">
          {!!c.data?.length && (
            <Card title="Business claims">
              <ul className="divide-y divide-border">
                {c.data.map((x) => (
                  <li key={x.id} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-navy">{(x.businesses as unknown as { name: string })?.name}</strong>
                      <Pill s={x.status} />
                    </div>
                    {x.admin_note && <p className="mt-1 text-sm">{x.admin_note}</p>}
                    {x.status === "more_info" && (
                      <div className="mt-2">
                        <Act
                          small
                          primary
                          note="Your answer"
                          done="Sent"
                          confirm="Send the information we asked for."
                          run={addClaimInfo.bind(null, x.id)}
                        >
                          Reply
                        </Act>
                      </div>
                    )}
                    {x.status === "approved" && (
                      <Link className="text-sm font-semibold text-primary underline" href="/dashboard/business/">
                        Open business dashboard
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {L("Businesses", b.data, "/business/")}
          {L("Events", e.data, "/events/")}
          {L("Jobs", j.data, "/jobs/")}
          {!!s.data?.length && (
            <Card title="Messages and requests">
              <ul className="divide-y divide-border">
                {s.data.map((x) => (
                  <li key={x.id} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span>
                        <strong className="text-navy">{K[x.kind]}</strong>
                        {x.businesses && `: ${(x.businesses as unknown as { name: string }).name}`}
                      </span>
                      <Pill s={x.status} />
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm">{x.message}</p>
                    {x.admin_note && <p className="mt-1 text-sm font-medium">Our note: {x.admin_note}</p>}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}
    </>
  );
}
