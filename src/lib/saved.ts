import "server-only";
import { publicDb } from "./supabase/public";
export type Saved = { id: string; item_id: string; item_type: string; collection_id?: string | null; at: string };
export type Named = Saved & { name: string; href: string; sub: string };
/** Adds names and links to saved or viewed items. Items that were unpublished are left out. */
export async function named(rows: Saved[]): Promise<Named[]> {
  const db = publicDb(),
    ids = (t: string[]) => rows.filter((r) => t.includes(r.item_type)).map((r) => r.item_id),
    g = async (t: string[], q: (i: string[]) => PromiseLike<{ data: unknown }>) => {
      const i = [...new Set(ids(t))];
      return i.length ? (((await q(i)).data as Record<string, unknown>[]) ?? []) : [];
    },
    [b, a, e] = await Promise.all([
      g(["business", "restaurant"], (i) =>
        db.from("businesses").select("id,name,slug,categories!businesses_primary_category_id_fkey(name)").in("id", i),
      ),
      g(["attraction"], (i) => db.from("attractions").select("id,name,slug,zip_code").in("id", i)),
      g(["event"], (i) => db.from("events").select("id,title,slug,event_occurrences(starts_at)").in("id", i)),
    ]);
  const m = new Map<string, { name: string; href: string; sub: string }>();
  for (const x of b)
    m.set(String(x.id), {
      name: String(x.name),
      href: `/business/${x.slug}/`,
      sub: (x.categories as { name: string } | null)?.name ?? "Business",
    });
  for (const x of a)
    m.set(String(x.id), {
      name: String(x.name),
      href: `/attractions/${x.slug}/`,
      sub: `Attraction, ${x.zip_code ?? "Katy"}`,
    });
  for (const x of e)
    m.set(String(x.id), {
      name: String(x.title),
      href: `/events/${x.slug}/`,
      sub: (x.event_occurrences as { starts_at: string }[])?.[0]
        ? new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "America/Chicago" }).format(
            new Date((x.event_occurrences as { starts_at: string }[])[0].starts_at),
          )
        : "Event",
    });
  return rows.flatMap((r) => {
    const x = m.get(r.item_id);
    return x ? [{ ...r, ...x }] : [];
  });
}
