import Link from "@/components/dash/link";
import { notFound } from "next/navigation";
import {
  CategoriesEditor,
  GalleryEditor,
  HoursEditor,
  LocationsEditor,
  MergePanel,
  OwnersPanel,
  ServicesEditor,
} from "@/components/dash/business-extras";
import { Head } from "@/components/dash/kit";
import { RecordForm } from "@/components/dash/record-form";
import { GiveBadge, type Given } from "@/components/dash/badges";
import { DeleteRecord } from "@/components/dash/delete-record";
import { RESOURCES } from "@/lib/admin/resources";
import { requireAdmin } from "@/lib/auth";
import { isoToKaty } from "@/lib/format";
import { userDb } from "@/lib/supabase/server";
import type { Loc } from "@/lib/types";
export default async function P({ params }: { params: Promise<{ resource: string; id: string }> }) {
  await requireAdmin();
  const { resource, id } = await params,
    r = Object.hasOwn(RESOURCES, resource) ? RESOURCES[resource] : null;
  if (!r || (id !== "new" && !/^[0-9a-f-]{36}$/.test(id))) notFound();
  const db = await userDb(),
    relations: Record<string, { value: string; label: string }[]> = {};
  for (const f of r.fields.filter((x) => x.from)) {
    const rows: { value: string; label: string }[] = [];
    for (let i = 0; i < 20000; i += 1000) {
      const { data } = await db
        .from(f.from!.table)
        .select(`id,${f.from!.label}${f.from!.table === "categories" ? ",section" : ",slug"}`)
        .order(f.from!.label)
        .range(i, i + 999);
      const d = (data ?? []) as unknown as Record<string, string>[];
      rows.push(
        ...d.map((x) => ({
          value: x.id,
          label: f.from!.table === "categories" ? `${x.name} (${x.section})` : `${x[f.from!.label]} (${x.slug})`,
        })),
      );
      if (d.length < 1000) break;
    }
    relations[f.name] = rows;
  }
  let row: Record<string, unknown> = r.defaults ?? {};
  if (id !== "new") {
    const { data } = await db
      .from(r.table)
      .select(r.key === "events" ? "*,event_occurrences(starts_at,ends_at)" : "*")
      .eq("id", id)
      .maybeSingle();
    if (!data) notFound();
    row = data as unknown as Record<string, unknown>;
  }
  if (r.key === "events")
    row = {
      ...row,
      dates: ((row.event_occurrences as { starts_at: string; ends_at: string | null }[]) ?? [])
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
        .map((o) => ({ starts: isoToKaty(o.starts_at), ends: o.ends_at ? isoToKaty(o.ends_at) : "" })),
    };
  const x =
    r.business && id !== "new"
      ? await Promise.all([
          db
            .from("business_locations")
            .select("*,business_hours(*)")
            .eq("business_id", id)
            .order("is_primary", { ascending: false }),
          db.from("business_services").select("name,description,price").eq("business_id", id).order("sort"),
          db.from("business_images").select("url,alt").eq("business_id", id).order("sort"),
          db.from("business_owners").select("profiles(email,full_name)").eq("business_id", id),
          db.from("business_categories").select("category_id").eq("business_id", id),
          db.from("categories").select("id,name,section").order("name"),
          db.rpc("admin_badges").eq("business_id", id),
        ])
      : null;
  return (
    <>
      <p className="mb-2 text-sm">
        <Link className="text-primary underline" href={`/admin/${resource}/`}>
          {r.title}
        </Link>
      </p>
      <Head title={id === "new" ? `Add ${r.one}` : String(row[r.label] ?? `Edit ${r.one}`)}>
        {id !== "new" && (
          <DeleteRecord resource={resource} id={id} name={String(row[r.label])} status={String(row.status)} />
        )}
      </Head>
      <div className="max-w-5xl space-y-5">
        <RecordForm key={id + String(row.updated_at)} resource={resource} id={id} initial={row} relations={relations} />
        {x ? (
          <>
            <LocationsEditor key={"l" + JSON.stringify(x[0].data).length} biz={id} items={(x[0].data ?? []) as Loc[]} />
            {(x[0].data as Loc[] | null)?.map((l) => (
              <HoursEditor
                key={l.id}
                location={l.id}
                label={(x[0].data?.length ?? 0) > 1 ? (l.label ?? l.address ?? "") : ""}
                hours={l.business_hours}
              />
            ))}
            <CategoriesEditor
              biz={id}
              all={x[5].data ?? []}
              on={(x[4].data ?? []).map((c) => c.category_id)}
              main={row.primary_category_id as string | null}
            />
            <ServicesEditor biz={id} items={x[1].data ?? []} />
            <GalleryEditor biz={id} items={x[2].data ?? []} />
            <OwnersPanel
              biz={id}
              owners={(x[3].data ?? []).map((o) => {
                const p = o.profiles as unknown as { email: string; full_name: string };
                return { email: p.email, name: p.full_name || p.email };
              })}
            />
            <GiveBadge biz={{ id, name: String(row.name), sub: null }} given={(x[6].data ?? []) as Given[]} />
            <MergePanel biz={id} name={String(row.name)} />
          </>
        ) : (
          r.business && (
            <p className="panel p-5">
              Save the business first. Then you can add its address, hours, photos and services.
            </p>
          )
        )}
      </div>
    </>
  );
}
