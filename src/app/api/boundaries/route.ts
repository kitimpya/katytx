import { getBoundary } from "@/lib/data";
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams,
    k = p.get("kind") ?? "";
  if (!["zip", "county", "city"].includes(k)) return Response.json({ error: "Unknown boundary" }, { status: 400 });
  return Response.json(await getBoundary(k, p.get("ref")), { headers: { "Cache-Control": "public, s-maxage=86400" } });
}
