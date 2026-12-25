import { getCounts } from "@/lib/data";
import { publicDb } from "@/lib/supabase/public";
import { unstable_cache } from "next/cache";
import type { Pt } from "@/components/site/map-shared";
const load = unstable_cache(
  async () => {
    const [{ data, error }, cats] = await Promise.all([publicDb().rpc("map_points"), getCounts()]);
    if (error) throw new Error(error.message);
    const icon = new Map(cats.map((c) => [c.name, c.icon]));
    // Businesses carry the icon of their category, attractions the icon of their kind.
    return (data as Pt[]).map((p) => ({
      ...p,
      i:
        p.g === "Parks" || p.g === "Attractions"
          ? p.c?.toLowerCase().replaceAll(" ", "-")
          : (icon.get(p.c ?? "") ?? undefined),
    }));
  },
  ["map-points-2"],
  { tags: ["content"], revalidate: 3600 },
);
export async function GET() {
  try {
    return Response.json(await load(), {
      headers: { "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch {
    return Response.json([], { status: 503 });
  }
}
