import { publicDb } from "@/lib/supabase/public";
import { unstable_cache } from "next/cache";
const load = unstable_cache(
  async () => {
    const { data, error } = await publicDb().rpc("map_points");
    if (error) throw new Error(error.message);
    return data;
  },
  ["map-points"],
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
