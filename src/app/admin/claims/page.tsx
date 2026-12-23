import Link from "@/components/dash/link";
import { decideClaim } from "@/app/actions/admin";
import { Act } from "@/components/dash/action";
import { Evidence } from "@/components/dash/evidence";
import { Head, None, Pill } from "@/components/dash/kit";
import { TabsNav } from "@/components/dash/tabs-nav";
import { requireAdmin } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { userDb } from "@/lib/supabase/server";
export const metadata = { title: "Business Claims" };
export default async function P({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const s = (await searchParams).status ?? "open",
    db = await userDb();
  let q = db
    .from("business_claims")
    .select("*,businesses(id,name,slug,phone,website,claimed)")
    .order("created_at", { ascending: false })
    .limit(100);
  q = s === "open" ? q.in("status", ["pending", "more_info"]) : s === "all" ? q : q.eq("status", s);
  const { data } = await q;
  return (
    <>
      <Head
        title="Business Claims"
        sub="Check that the person speaks for the business. A call to the listed phone number is a good test. Documents stay private."
      />
      <TabsNav
        base="/admin/claims/"
        param="status"
        value={s}
        items={[
          ["open", "Open"],
          ["approved", "Approved"],
          ["rejected", "Rejected"],
          ["all", "All"],
        ]}
      />
      {data?.length ? (
        <ul className="space-y-3">
          {data.map((c) => {
            const b = c.businesses as unknown as {
              id: string;
              name: string;
              phone: string | null;
              website: string | null;
              claimed: boolean;
            };
            return (
              <li key={c.id} className="panel p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <Link className="text-lg font-bold text-primary" href={`/admin/businesses/${b.id}/`}>
                    {b.name}
                  </Link>
                  <Pill s={c.status} />
                  {b.claimed && <span className="text-sm font-semibold text-[#6B4700]">Already has an owner</span>}
                  <span className="text-sm text-muted-foreground">{fmtDate(c.created_at)}</span>
                </div>
                <dl className="mt-3 grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="inline text-muted-foreground">Person: </dt>
                    <dd className="inline font-semibold">
                      {c.contact_name}
                      {c.job_title && `, ${c.job_title}`}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-muted-foreground">Email: </dt>
                    <dd className="inline">{c.email}</dd>
                  </div>
                  <div>
                    <dt className="inline text-muted-foreground">Their phone: </dt>
                    <dd className="inline">{c.phone ?? "Not given"}</dd>
                  </div>
                  <div>
                    <dt className="inline text-muted-foreground">Listed phone: </dt>
                    <dd className="inline">{b.phone ?? "None"}</dd>
                  </div>
                  <div>
                    <dt className="inline text-muted-foreground">Listed website: </dt>
                    <dd className="inline">{b.website ?? "None"}</dd>
                  </div>
                </dl>
                <p className="mt-3 whitespace-pre-line">{c.message}</p>
                <div className="mt-3">
                  {c.evidence_paths.length ? (
                    <Evidence paths={c.evidence_paths} />
                  ) : (
                    <p className="text-sm text-muted-foreground">No documents attached.</p>
                  )}
                </div>
                {c.admin_note && (
                  <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm">Your note: {c.admin_note}</p>
                )}
                {["pending", "more_info"].includes(c.status) && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Act
                      primary
                      done="Claim approved"
                      confirm={`Give ${c.contact_name} control of ${b.name}?`}
                      run={decideClaim.bind(null, c.id, "approved")}
                    >
                      Approve
                    </Act>
                    <Act note="What do you need?" done="Request sent" run={decideClaim.bind(null, c.id, "more_info")}>
                      Ask for more
                    </Act>
                    <Act danger note="Reason" done="Claim rejected" run={decideClaim.bind(null, c.id, "rejected")}>
                      Reject
                    </Act>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <None>No claims here.</None>
      )}
    </>
  );
}
