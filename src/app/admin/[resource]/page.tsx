import Link from "@/components/dash/link";
import { notFound } from "next/navigation";
import { Bad, Head } from "@/components/dash/kit";
import { ResourceTable } from "@/components/dash/resource-table";
import { RESOURCES } from "@/lib/admin/resources";
import { requireAdmin } from "@/lib/auth";
import { userDb } from "@/lib/supabase/server";
const SIZE = 50;
export default async function P({
  params,
  searchParams,
}: {
  params: Promise<{ resource: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  await requireAdmin();
  const { resource } = await params,
    sp = await searchParams,
    r = Object.hasOwn(RESOURCES, resource) ? RESOURCES[resource] : null;
  if (!r) notFound();
  const db = await userDb(),
    page = Math.max(1, Number(sp.page) || 1);
  const sel = r.business
    ? `*,categories!businesses_primary_category_id_fkey${r.filter?.col.startsWith("categories.") ? "!inner" : ""}(name,section)`
    : r.key === "events"
      ? "*,event_occurrences(starts_at)"
      : r.key === "deals"
        ? "*,businesses(name)"
        : "*";
  let q = db.from(r.table).select(sel, { count: "exact" });
  if (sp.q) {
    const s = sp.q.replace(/[,()%*\\"]/g, " ").trim();
    if (s) q = q.or(r.search.map((c) => `${c}.ilike.%${s}%`).join(","));
  }
  if (sp.status && r.statuses?.includes(sp.status)) q = q.eq("status", sp.status);
  if (r.filter)
    q =
      r.filter.op === "in" ? q.in(r.filter.col, r.filter.val as string[]) : q.eq(r.filter.col, r.filter.val as string);
  const { data, count, error } = await q
    .order(r.order?.[0] ?? "updated_at", { ascending: r.order?.[1] ?? false })
    .range((page - 1) * SIZE, page * SIZE - 1);
  return (
    <>
      <Head title={r.title} sub={r.note}>
        <Link className="btn btn-primary" href={`/admin/${resource}/new/`}>
          Add {r.one}
        </Link>
      </Head>
      {error ? (
        <Bad m={`These records could not be loaded: ${error.message}`} />
      ) : (
        <ResourceTable
          resource={resource}
          rows={(data ?? []) as unknown as Record<string, unknown>[]}
          total={count ?? 0}
          page={page}
          size={SIZE}
        />
      )}
    </>
  );
}
