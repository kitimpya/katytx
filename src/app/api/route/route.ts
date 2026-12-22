import { allow } from "@/lib/limit";
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams,
    n = ["a", "b", "c", "d"].map((k) => Number(p.get(k))),
    base = process.env.ROUTING_URL?.replace(/\/$/, "");
  if (n.some((x) => !Number.isFinite(x))) return Response.json({ error: "Choose two places." }, { status: 400 });
  if (!base) return Response.json({ connected: false });
  if (!(await allow("route", 40, 3600)))
    return Response.json({ error: "Too many routes. Try again later." }, { status: 429 });
  try {
    const r = await fetch(
      `${base}/route/v1/driving/${n[1]},${n[0]};${n[3]},${n[2]}?overview=simplified&geometries=geojson`,
      { signal: AbortSignal.timeout(9000), next: { revalidate: 604800 } },
    );
    const x = (await r.json()).routes?.[0];
    if (!x) return Response.json({ connected: true, error: "No driving route found." });
    return Response.json({
      connected: true,
      miles: x.distance / 1609.344,
      minutes: x.duration / 60,
      line: x.geometry.coordinates,
    });
  } catch {
    return Response.json({ connected: false });
  }
}
