import Link from "@/components/dash/link";
import { notFound } from "next/navigation";
import { Bad, Head } from "@/components/dash/kit";
import { ResourceTable, type Filter } from "@/components/dash/resource-table";
import { RESOURCES } from "@/lib/admin/resources";
import { requireAdmin } from "@/lib/auth";
import { userDb } from "@/lib/supabase/server";
const SIZE = 50,
  YES: [string, string][] = [
    ["yes", "Yes"],
    ["no", "No"],
  ],
  /** Details a listing can lack, so an administrator can find what is left to fill in. */
  GAPS: Record<string, string> = {
    photo: "cover_url",
    phone: "phone",
    website: "website",
    description: "description",
    email: "email",
  },
  SORT: Record<string, [string, boolean]> = {
    name: ["name", true],
    new: ["created_at", false],
    old: ["created_at", true],
  };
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
  const zip = r.business && /^\d{5}$/.test(sp.zip ?? "") ? sp.zip : null,
    // Yes or no, and lists of fixed choices, come from the form of this kind of record.
    choices = r.fields.filter(
      (f) => f.name !== "status" && (f.type === "bool" || (f.type === "select" && (f.options?.length ?? 0) > 1)),
    );
  const sel = r.business
    ? `*,business_locations${zip ? "!inner" : ""}(address,zip_code),categories!businesses_primary_category_id_fkey${r.filter?.col.startsWith("categories.") ? "!inner" : ""}(name,section)`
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
  if (zip) q = q.eq("business_locations.zip_code", zip);
  if (r.business) {
    if (/^[0-9a-f-]{36}$/.test(sp.category ?? "")) q = q.eq("primary_category_id", sp.category);
    if (sp.photo === "yes") q = q.not("cover_url", "is", null);
    if (Object.hasOwn(GAPS, sp.missing ?? "")) q = q.is(GAPS[sp.missing], null);
  }
  for (const f of choices) {
    const v = sp[f.name];
    if (!v) continue;
    if (f.type === "bool") q = v === "yes" ? q.is(f.name, true) : q.not(f.name, "is", true);
    else if (f.options!.some(([k]) => k === v)) q = q.eq(f.name, v);
  }
  if (r.filter)
    q =
      r.filter.op === "in" ? q.in(r.filter.col, r.filter.val as string[]) : q.eq(r.filter.col, r.filter.val as string);
  const [by, up] =
    r.label === "name" && Object.hasOwn(SORT, sp.sort ?? "")
      ? SORT[sp.sort]
      : [r.order?.[0] ?? "updated_at", r.order?.[1] ?? false];
  const [{ data, count, error }, { data: cats }, { data: zips }] = await Promise.all([
    q
      .order(by, { ascending: up })
      .order("id")
      .range((page - 1) * SIZE, page * SIZE - 1),
    r.business
      ? db.from("categories").select("id,name,section").order("name")
      : { data: null as { id: string; name: string; section: string }[] | null },
    r.business ? db.from("zip_codes").select("slug").order("slug") : { data: null as { slug: string }[] | null },
  ]);
  const section = r.filter?.col === "categories.section" ? r.filter.val : null,
    filters: Filter[] = [
      ...(r.business
        ? [
            {
              key: "category",
              label: "Category",
              options: (cats ?? [])
                .filter((c) => !section || c.section === section)
                .map((c) => [c.id, c.name.replace(" in Katy, Texas", "")] as [string, string]),
            },
            { key: "zip", label: "ZIP code", options: (zips ?? []).map((z) => [z.slug, z.slug] as [string, string]) },
            { key: "photo", label: "Photo", options: [["yes", "Has a photo"]] as [string, string][] },
            {
              key: "missing",
              label: "Missing",
              options: Object.keys(GAPS).map((k) => [k, `No ${k}`] as [string, string]),
            },
          ]
        : []),
      ...choices.map((f) => ({ key: f.name, label: f.label, options: f.type === "bool" ? YES : f.options! })),
      ...(r.label === "name"
        ? [
            {
              key: "sort",
              label: "Sort",
              options: [
                ["name", "Name A to Z"],
                ["new", "Newest first"],
                ["old", "Oldest first"],
              ] as [string, string][],
            },
          ]
        : []),
    ];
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
          filters={filters}
        />
      )}
    </>
  );
}
