/* eslint-disable @typescript-eslint/no-explicit-any -- export rows have a different shape per table */
import { getMe } from "@/lib/auth";
import { ENTITIES, toCsv } from "@/lib/admin/import";
import { isoToKaty } from "@/lib/format";
import { userDb } from "@/lib/supabase/server";
const file = (name: string, body: string) =>
    new Response(body, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${name}.csv"`,
        "Cache-Control": "no-store",
      },
    }),
  D = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
export async function GET(req: Request) {
  const me = await getMe();
  if (!me?.roles.includes("admin") || (me.mfa && me.aal !== "aal2"))
    return new Response("Administrator access required", { status: 403 });
  const p = new URL(req.url).searchParams,
    k = p.get("entity") ?? "",
    db = await userDb();
  if (p.get("errors")) {
    const { data } = await db
      .from("import_errors")
      .select("row_number,row_data,error")
      .eq("import_id", p.get("errors")!)
      .order("row_number")
      .limit(5000);
    const cols = [...new Set((data ?? []).flatMap((x) => Object.keys(x.row_data)))];
    return file(
      "failed-rows",
      toCsv(
        [...cols, "error"],
        (data ?? []).map((x) => [...cols.map((c) => x.row_data[c]), x.error]),
      ),
    );
  }
  const e = Object.hasOwn(ENTITIES, k) ? ENTITIES[k] : null;
  if (!e) return new Response("Unknown type", { status: 400 });
  if (p.get("template")) return file(`${k}-template`, toCsv(e.cols, [e.sample]));
  const rows: Record<string, unknown>[] = [];
  for (let i = 0; ; i += 500) {
    let q = db
      .from(e.table)
      .select(
        e.table === "businesses"
          ? `*,categories!businesses_primary_category_id_fkey${k === "restaurants" ? "!inner" : ""}(name,section),business_locations(*,neighborhoods(name),business_hours(*)),business_services(name)`
          : e.table === "events"
            ? "*,event_occurrences(starts_at,ends_at)"
            : "*",
      );
    if (k === "restaurants") q = q.eq("categories.section", "restaurants");
    if (k === "parks") q = q.contains("kinds", ["parks"]);
    const { data, error } = await q.order("id").range(i, i + 499);
    if (error) return new Response("The export did not finish: " + error.message, { status: 500 });
    rows.push(...((data ?? []) as unknown as Record<string, unknown>[]));
    if ((data?.length ?? 0) < 500) break;
  }
  const val = (r: Record<string, any>, c: string): unknown => {
    const l = r.business_locations?.find((x: any) => x.is_primary) ?? r.business_locations?.[0];
    switch (c) {
      case "business_name":
        return r.name;
      case "category":
        return r.categories?.name ?? r.category;
      case "address":
      case "city":
      case "state":
      case "zip_code":
      case "county":
      case "latitude":
      case "longitude":
        return e.table === "businesses" ? l?.[c] : e.table === "zip_codes" && c === "zip_code" ? r.slug : r[c];
      case "neighborhood":
        return l?.neighborhoods?.name;
      case "price_range":
        return r.price_range ? "$".repeat(r.price_range) : "";
      case "services":
        return r.business_services?.map((s: any) => s.name);
      case "types":
        return r.kinds;
      case "image_url":
        return r.cover_url ?? r.image_url;
      case "starts_at":
      case "ends_at": {
        const o = r.event_occurrences?.[0]?.[c];
        return o ? isoToKaty(o).replace("T", " ") : "";
      }
      case "opening_hours":
        return l?.business_hours
          ?.filter((h: any) => h.day != null)
          .sort((a: any, b: any) => a.day - b.day)
          .map((h: any) => `${D[h.day]} ${h.is_closed ? "closed" : `${h.opens.slice(0, 5)}-${h.closes.slice(0, 5)}`}`)
          .join("; ");
      default:
        return r[c];
    }
  };
  return file(
    `explore-katy-${k}`,
    toCsv(
      e.cols,
      rows.map((r) => e.cols.map((c) => val(r, c))),
    ),
  );
}
