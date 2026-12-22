import { revalidateTag } from "next/cache";
import { z } from "zod";
import { getMe } from "@/lib/auth";
import { ENTITIES, cleanRow } from "@/lib/admin/import";
import { katyToIso, slugify } from "@/lib/format";
import { userDb } from "@/lib/supabase/server";
export const maxDuration = 60;
const B = z.discriminatedUnion("step", [
  z.object({
    step: z.literal("start"),
    entity: z.string(),
    filename: z.string().max(200),
    total: z.number().int().min(1).max(50000),
    options: z.object({ existing: z.enum(["skip", "update"]), publish: z.boolean(), category: z.string().optional() }),
  }),
  z.object({
    step: z.literal("rows"),
    id: z.uuid(),
    rows: z.array(z.object({ n: z.number().int(), r: z.record(z.string(), z.string()) })).max(100),
  }),
  z.object({ step: z.literal("finish"), id: z.uuid() }),
]);
type Db = Awaited<ReturnType<typeof userDb>>;
const check = <T>(x: { data: T; error: { message: string; code?: string } | null }) => {
  if (x.error)
    throw new Error(x.error.code === "23505" ? "Another record already uses this name or address." : x.error.message);
  return x.data;
};
async function unique(db: Db, table: string, slug: string, seen: Set<string>) {
  let s = slug || "listing",
    i = 2;
  for (;;) {
    if (!seen.has(s)) {
      const d = check(await db.from(table).select("id").eq("slug", s).limit(1)) as unknown[];
      if (!d.length) break;
    }
    s = `${slug}-${i++}`;
  }
  seen.add(s);
  return s;
}
export async function POST(req: Request) {
  const me = await getMe();
  if (!me?.roles.includes("admin") || (me.mfa && me.aal !== "aal2"))
    return Response.json({ error: "Administrator access required" }, { status: 403 });
  if (req.headers.get("sec-fetch-site") && !["same-origin", "none"].includes(req.headers.get("sec-fetch-site")!))
    return Response.json({ error: "Blocked" }, { status: 403 });
  const p = B.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "The import request was not valid." }, { status: 400 });
  const b = p.data,
    db = await userDb();
  if (b.step === "start") {
    if (!Object.hasOwn(ENTITIES, b.entity)) return Response.json({ error: "Unknown type" }, { status: 400 });
    const { data, error } = await db
      .from("import_history")
      .insert({ entity: b.entity, filename: b.filename, total: b.total, user_id: me.id, options: b.options })
      .select("id")
      .single();
    return error ? Response.json({ error: error.message }, { status: 500 }) : Response.json({ id: data.id });
  }
  const { data: h } = await db.from("import_history").select("*").eq("id", b.id).maybeSingle();
  if (!h) return Response.json({ error: "Import not found" }, { status: 404 });
  if (b.step === "finish") {
    await db.from("import_history").update({ status: "completed" }).eq("id", b.id);
    revalidateTag("content", { expire: 0 });
    return Response.json(h);
  }
  if (h.status !== "running") return Response.json({ error: "This import is already finished." }, { status: 409 });
  const table = ENTITIES[h.entity].table,
    isBiz = table === "businesses",
    opt = h.options as { existing: string; publish: boolean; category?: string },
    cats =
      isBiz || table === "categories"
        ? (check(await db.from("categories").select("id,name,slug,section")) as {
            id: string;
            name: string;
            slug: string;
            section: string;
          }[])
        : [],
    hoods = isBiz
      ? (check(await db.from("neighborhoods").select("id,name,slug")) as { id: string; name: string; slug: string }[])
      : [],
    seen = new Set<string>();
  const cat = (t?: string) => {
    if (!t) return null;
    const s = slugify(t),
      sec = h.entity === "restaurants" ? "restaurants" : null,
      l = cats.filter(
        (c) => c.slug === s || slugify(c.name) === s || slugify(c.name).split("-and-")[0] === s || c.slug === s + "s",
      );
    return l.find((c) => !sec || c.section === sec) ?? l[0] ?? null;
  };
  const out = { inserted: 0, updated: 0, skipped: 0, failed: 0 },
    errs: { import_id: string; row_number: number; row_data: object; error: string }[] = [];
  for (const { n, r } of b.rows) {
    let created: string | null = null;
    try {
      const c = cleanRow(h.entity, opt.category && !r.category ? { ...r, category: opt.category } : r, opt.publish),
        rec = c.rec;
      let old: { id: string } | null = null;
      if (isBiz) {
        const k = cat(c.cat);
        if (!k) throw new Error(`category: “${c.cat}” does not exist. Add it under Categories first.`);
        const sub = cat(c.sub);
        if (c.sub && !sub) throw new Error(`subcategory: “${c.sub}” does not exist.`);
        rec.primary_category_id = k.id;
        const hood = c.hood ? hoods.find((x) => slugify(x.name) === slugify(c.hood!)) : null;
        if (c.hood && !hood) throw new Error(`neighborhood: “${c.hood}” does not exist.`);
        if (hood) c.loc!.neighborhood_id = hood.id;
        // Same phone, same web address slug, or same name at the same street address or ZIP code.
        if (r.slug)
          old =
            (check(await db.from("businesses").select("id").eq("slug", rec.slug).limit(1)) as { id: string }[])[0] ??
            null;
        if (!old && rec.phone)
          old =
            (
              check(
                await db
                  .from("businesses")
                  .select("id")
                  .eq("phone", rec.phone)
                  .ilike("name", String(rec.name).replace(/[%_\\]/g, "\\$&"))
                  .limit(1),
              ) as { id: string }[]
            )[0] ?? null;
        if (!old) {
          const same = check(
              await db
                .from("businesses")
                .select("id,business_locations(address,zip_code)")
                .ilike("name", String(rec.name).replace(/[%_\\]/g, "\\$&"))
                .limit(50),
            ) as { id: string; business_locations: { address: string | null; zip_code: string | null }[] }[],
            a = slugify(String(c.loc!.address ?? ""));
          old =
            same.find((x) =>
              x.business_locations.some((l) =>
                a ? slugify(l.address ?? "") === a : l.zip_code === c.loc!.zip_code && !l.address,
              ),
            ) ?? null;
        }
      } else {
        const key = "slug",
          q = await db.from(table).select("id").eq(key, rec.slug).limit(1);
        old = (check(q) as { id: string }[])[0] ?? null;
        if (table === "categories")
          old =
            (
              check(
                await db.from("categories").select("id").eq("slug", rec.slug).eq("section", rec.section).limit(1),
              ) as { id: string }[]
            )[0] ?? null;
        if (c.parent) {
          const pc = cat(c.parent);
          if (!pc) throw new Error(`parent: “${c.parent}” does not exist.`);
          rec.parent_id = pc.id;
        }
      }
      if (old && opt.existing === "skip") {
        out.skipped++;
        continue;
      }
      if (old) {
        const prev = check(await db.from(table).select("*").eq("id", old.id).single()),
          pl = isBiz
            ? ((
                check(
                  await db
                    .from("business_locations")
                    .select("*")
                    .eq("business_id", old.id)
                    .eq("is_primary", true)
                    .limit(1),
                ) as Record<string, unknown>[]
              )[0] ?? null)
            : null,
          ch = Object.fromEntries(
            Object.entries(rec).filter(
              ([k, v]) =>
                k !== "slug" &&
                v != null &&
                v !== "" &&
                !(Array.isArray(v) && !v.length) &&
                (k !== "status" || opt.publish),
            ),
          );
        check(
          await db
            .from("import_items")
            .insert({ import_id: h.id, record_id: old.id, action: "update", previous: { record: prev, location: pl } }),
        );
        check(await db.from(table).update(ch).eq("id", old.id));
        if (pl) {
          const lc = Object.fromEntries(Object.entries(c.loc!).filter(([, v]) => v != null));
          if (Object.keys(lc).length) check(await db.from("business_locations").update(lc).eq("id", pl.id));
        } else if (isBiz)
          check(await db.from("business_locations").insert({ ...c.loc, business_id: old.id, is_primary: true }));
        created = null;
        await extras(db, old.id, c, isBiz, table, cat(c.sub)?.id, false);
        out.updated++;
      } else {
        rec.slug = table === "zip_codes" ? rec.slug : await unique(db, table, String(rec.slug), seen);
        const ins = check(
          await db
            .from(table)
            .insert({
              ...rec,
              ...(["businesses", "attractions", "schools", "events"].includes(table) ? { import_id: h.id } : {}),
              ...(isBiz ? { source: "CSV import" } : {}),
            })
            .select("id")
            .single(),
        ) as { id: string };
        created = ins.id;
        if (isBiz)
          check(await db.from("business_locations").insert({ ...c.loc, business_id: created, is_primary: true }));
        await extras(db, created, c, isBiz, table, cat(c.sub)?.id, true);
        check(await db.from("import_items").insert({ import_id: h.id, record_id: created, action: "insert" }));
        out.inserted++;
      }
    } catch (e) {
      if (created) await db.from(table).delete().eq("id", created);
      out.failed++;
      errs.push({
        import_id: h.id,
        row_number: n,
        row_data: r,
        error: e instanceof Error ? e.message.slice(0, 400) : "Unknown problem",
      });
    }
  }
  if (errs.length) await db.from("import_errors").insert(errs);
  await db
    .from("import_history")
    .update({
      inserted: h.inserted + out.inserted,
      updated: h.updated + out.updated,
      skipped: h.skipped + out.skipped,
      failed: h.failed + out.failed,
    })
    .eq("id", h.id);
  return Response.json({ ...out, errors: errs.map((e) => ({ n: e.row_number, error: e.error })) });
}
async function extras(
  db: Db,
  id: string,
  c: ReturnType<typeof cleanRow>,
  isBiz: boolean,
  table: string,
  sub: string | undefined,
  fresh: boolean,
) {
  if (isBiz) {
    check(
      await db.from("business_categories").upsert(
        [c.rec.primary_category_id as string, sub].filter(Boolean).map((k) => ({ business_id: id, category_id: k })),
        { ignoreDuplicates: true },
      ),
    );
    if (c.hours?.length) {
      const l = check(
        await db.from("business_locations").select("id").eq("business_id", id).eq("is_primary", true).single(),
      ) as { id: string };
      if (!fresh) check(await db.from("business_hours").delete().eq("location_id", l.id).not("day", "is", null));
      check(await db.from("business_hours").insert(c.hours.map((x) => ({ ...x, location_id: l.id }))));
    }
    if (c.services?.length) {
      if (!fresh) check(await db.from("business_services").delete().eq("business_id", id));
      check(
        await db
          .from("business_services")
          .insert(c.services.map((name, sort) => ({ business_id: id, name: name.slice(0, 160), sort }))),
      );
    }
    if (c.image) check(await db.from("businesses").update({ cover_url: c.image }).eq("id", id));
  }
  if (table === "events" && c.dates) {
    if (!fresh) check(await db.from("event_occurrences").delete().eq("event_id", id));
    check(
      await db.from("event_occurrences").insert({
        event_id: id,
        starts_at: katyToIso(c.dates.starts),
        ends_at: c.dates.ends ? katyToIso(c.dates.ends) : null,
      }),
    );
  }
}
