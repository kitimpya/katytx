import Link from "@/components/dash/link";
import { setRole, setSuspended } from "@/app/actions/admin";
import { Act } from "@/components/dash/action";
import { Head, None, Pill } from "@/components/dash/kit";
import { TabsNav } from "@/components/dash/tabs-nav";
import { requireAdmin } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { userDb } from "@/lib/supabase/server";
export const metadata = { title: "Users" };
export default async function P({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; q?: string; user?: string }>;
}) {
  const me = await requireAdmin(),
    boss = me.roles.includes("super_admin"),
    sp = await searchParams,
    role = sp.role ?? "all",
    db = await userDb();
  let q = db
    .from("profiles")
    .select(
      `id,email,full_name,status,created_at,user_roles${role === "all" || role === "suspended" ? "" : "!inner"}(role)`,
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (role === "suspended") q = q.eq("status", "suspended");
  else if (role !== "all") q = q.eq("user_roles.role", role);
  const s = sp.q?.replace(/[,()%*\\"]/g, " ").trim();
  if (s) q = q.or(`email.ilike.%${s}%,full_name.ilike.%${s}%`);
  if (sp.user && /^[0-9a-f-]{36}$/.test(sp.user)) q = q.eq("id", sp.user);
  const { data } = await q,
    one =
      sp.user && data?.length === 1
        ? await Promise.all([
            db.from("businesses").select("id,name,status,created_at").eq("submitted_by", sp.user),
            db.from("events").select("id,title,status,created_at").eq("submitted_by", sp.user),
            db.from("reviews").select("id,rating,body,status,created_at").eq("user_id", sp.user),
            db.from("business_owners").select("businesses(id,name)").eq("user_id", sp.user),
            db.from("submissions").select("id,kind,status,created_at").eq("user_id", sp.user),
            db
              .from("activity_logs")
              .select("id,action,entity,summary,created_at")
              .eq("user_id", sp.user)
              .order("created_at", { ascending: false })
              .limit(20),
          ])
        : null;
  return (
    <>
      <Head title="Users">
        <form className="flex gap-2">
          <input
            name="q"
            defaultValue={sp.q}
            className="field !w-60"
            placeholder="Name or email"
            aria-label="Search users"
          />
          <button className="btn btn-outline">Search</button>
        </form>
      </Head>
      <TabsNav
        base="/admin/users/"
        param="role"
        value={role}
        items={[
          ["all", "Everyone"],
          ["admin", "Administrators"],
          ["business_owner", "Business owners"],
          ["suspended", "Suspended"],
        ]}
      />
      {data?.length ? (
        <ul className="panel divide-y divide-border">
          {data.map((u) => {
            const r = (u.user_roles as { role: string }[]).map((x) => x.role);
            return (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div>
                  <Link className="font-bold text-primary" href={`/admin/users/?user=${u.id}`}>
                    {u.full_name || u.email}
                  </Link>
                  {u.status === "suspended" && (
                    <>
                      {" "}
                      <Pill s="suspended" />
                    </>
                  )}
                  <p className="text-sm text-muted-foreground">
                    {u.email}. Joined {fmtDate(u.created_at)}.{" "}
                    {r.includes("super_admin")
                      ? "Super administrator"
                      : r.includes("admin")
                        ? "Administrator"
                        : r.includes("business_owner")
                          ? "Business owner"
                          : "Visitor"}
                  </p>
                </div>
                {u.id !== me.id && !r.includes("super_admin") && (boss || !r.includes("admin")) && (
                  <div className="flex flex-wrap gap-2">
                    {boss && (
                      <Act
                        small
                        confirm={
                          r.includes("admin")
                            ? `Remove administrator access from ${u.email}?`
                            : `Give ${u.email} full control of the website?`
                        }
                        run={setRole.bind(null, u.id, "admin", !r.includes("admin"))}
                      >
                        {r.includes("admin") ? "Remove admin" : "Make admin"}
                      </Act>
                    )}
                    <Act small run={setRole.bind(null, u.id, "business_owner", !r.includes("business_owner"))}>
                      {r.includes("business_owner") ? "Remove owner role" : "Make owner"}
                    </Act>
                    <Act
                      small
                      danger={u.status === "active"}
                      confirm={
                        u.status === "active"
                          ? `Suspend ${u.email}? They will not be able to sign in or post.`
                          : undefined
                      }
                      done={u.status === "active" ? "Suspended" : "Restored"}
                      run={setSuspended.bind(null, u.id, u.status === "active")}
                    >
                      {u.status === "active" ? "Suspend" : "Restore"}
                    </Act>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <None>No users match.</None>
      )}
      {one && (
        <section className="panel mt-5 p-5">
          <h2 className="text-lg font-bold">Activity</h2>
          <dl className="mt-3 grid gap-5 text-sm md:grid-cols-2">
            {(
              [
                [
                  "Manages",
                  one[3].data?.map((x) => {
                    const b = x.businesses as unknown as { id: string; name: string };
                    return (
                      <Link key={b.id} className="block text-primary underline" href={`/admin/businesses/${b.id}/`}>
                        {b.name}
                      </Link>
                    );
                  }),
                ],
                [
                  "Submitted listings",
                  one[0].data?.map((x) => (
                    <Link key={x.id} className="block text-primary underline" href={`/admin/businesses/${x.id}/`}>
                      {x.name} ({x.status})
                    </Link>
                  )),
                ],
                [
                  "Submitted events",
                  one[1].data?.map((x) => (
                    <Link key={x.id} className="block text-primary underline" href={`/admin/events/${x.id}/`}>
                      {x.title} ({x.status})
                    </Link>
                  )),
                ],
                [
                  "Reviews",
                  one[2].data?.map((x) => (
                    <p key={x.id}>
                      {x.rating}/5 ({x.status}): {x.body.slice(0, 90)}
                    </p>
                  )),
                ],
                [
                  "Requests",
                  one[4].data?.map((x) => (
                    <p key={x.id}>
                      {x.kind.replace("_", " ")} ({x.status}), {fmtDate(x.created_at)}
                    </p>
                  )),
                ],
                [
                  "Admin actions",
                  one[5].data?.map((x) => (
                    <p key={x.id}>
                      {x.action} {x.entity}: {x.summary}
                    </p>
                  )),
                ],
              ] as [string, React.ReactNode[]][]
            ).map(([l, v]) => (
              <div key={l}>
                <dt className="font-bold text-navy">{l}</dt>
                <dd className="mt-1">{v?.length ? v : <span className="text-muted-foreground">None</span>}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </>
  );
}
