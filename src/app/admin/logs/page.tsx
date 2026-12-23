import { Head, None } from "@/components/dash/kit";
import { requireAdmin } from "@/lib/auth";
import { userDb } from "@/lib/supabase/server";
import { TZ } from "@/lib/env";
import Link from "@/components/dash/link";
export const metadata = { title: "Activity Logs" };
export default async function P({ searchParams }: { searchParams: Promise<{ page?: string; entity?: string }> }) {
  await requireAdmin();
  const sp = await searchParams,
    page = Math.max(1, Number(sp.page) || 1);
  let q = (await userDb())
    .from("activity_logs")
    .select("*,profiles(full_name,email)", { count: "exact" })
    .order("id", { ascending: false })
    .range((page - 1) * 100, page * 100 - 1);
  if (sp.entity) q = q.eq("entity", sp.entity);
  const { data, count } = await q;
  const u = (p: number) => `/admin/logs/?page=${p}${sp.entity ? `&entity=${encodeURIComponent(sp.entity)}` : ""}`;
  return (
    <>
      <Head
        title="Activity Logs"
        sub="Every change made by an administrator, newest first. These records cannot be edited here."
      />
      {data?.length ? (
        <>
          <div className="panel overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted text-left text-navy">
                  {["When (Katy time)", "Who", "Action", "What", "Record"].map((h) => (
                    <th key={h} className="px-4 py-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((x) => {
                  const p = x.profiles as unknown as { full_name: string; email: string } | null;
                  return (
                    <tr key={x.id} className="border-t border-border">
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        {new Intl.DateTimeFormat("en-US", {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: TZ,
                        }).format(new Date(x.created_at))}
                      </td>
                      <td className="px-4">{p?.full_name || p?.email || "Deleted account"}</td>
                      <td className="px-4 capitalize">
                        {x.action === "insert" ? "Added" : x.action === "update" ? "Changed" : "Deleted"}
                      </td>
                      <td className="px-4">
                        <Link className="text-primary underline" href={`/admin/logs/?entity=${x.entity}`}>
                          {x.entity.replace(/_/g, " ")}
                        </Link>
                      </td>
                      <td className="max-w-80 truncate px-4">{x.summary}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 flex gap-2">
            {page > 1 && (
              <Link className="chip" href={u(page - 1)}>
                Newer
              </Link>
            )}
            {(count ?? 0) > page * 100 && (
              <Link className="chip" href={u(page + 1)}>
                Older
              </Link>
            )}
            {sp.entity && (
              <Link className="chip" href="/admin/logs/">
                Show all
              </Link>
            )}
          </p>
        </>
      ) : (
        <None>No activity recorded yet.</None>
      )}
    </>
  );
}
