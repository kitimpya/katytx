import { held, type Held } from "@/lib/badges";
import { katyToday } from "@/lib/format";
import { publicDb } from "@/lib/supabase/public";
/** ?q= finds a business by name. ?slug= tells which badges it holds. Public information only. */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams,
    slug = p.get("slug") ?? "",
    q = (p.get("q") ?? "")
      .replace(/[%_\\,()*"]/g, " ")
      .trim()
      .slice(0, 60);
  if (slug) {
    if (!/^[a-z0-9-]{1,200}$/.test(slug)) return Response.json(null, { status: 404 });
    const read = (more = "") =>
        publicDb()
          .from("businesses")
          .select(`name,slug,verified,featured${more}`)
          .eq("slug", slug)
          .maybeSingle<{
            name: string;
            slug: string;
            verified: boolean;
            featured: boolean;
            business_badges?: Held[];
          }>(),
      full = await read(",business_badges(badge,expires_on)"),
      { data, error } = full.error?.code === "PGRST200" ? await read() : full;
    if (error) return Response.json(null, { status: 503 });
    return data
      ? Response.json({ name: data.name, slug: data.slug, badges: held(data, katyToday()).map((x) => x.k) })
      : Response.json(null, { status: 404 });
  }
  if (q.length < 2) return Response.json([]);
  const { data, error } = await publicDb()
    .from("businesses")
    .select("name,slug,business_locations(address,zip_code,is_primary)")
    .ilike("name", `%${q}%`)
    .order("name")
    .limit(8);
  if (error) return Response.json([], { status: 503 });
  return Response.json(
    data.map((b) => {
      const l = b.business_locations.find((x) => x.is_primary) ?? b.business_locations[0];
      return {
        label: b.name,
        sublabel: l?.address ?? `Katy, TX ${l?.zip_code ?? ""}`.trim(),
        href: `/business/${b.slug}/`,
      };
    }),
  );
}
