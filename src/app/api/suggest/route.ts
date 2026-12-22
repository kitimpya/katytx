import { publicDb } from "@/lib/supabase/public";
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 60) ?? "";
  if (q.length < 2) return Response.json([]);
  const { data, error } = await publicDb().rpc("suggest", { q, lim: 9 });
  if (error) return Response.json([], { status: 503 });
  return Response.json(data, { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" } });
}
