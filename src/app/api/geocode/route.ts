import { allow } from "@/lib/limit";
import { publicDb } from "@/lib/supabase/public";
/** Address lookup through the U.S. Census Bureau geocoder, then our stored Census boundaries. */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams,
    q = p.get("q")?.trim().slice(0, 120);
  let lat = Number(p.get("lat")),
    lng = Number(p.get("lng")),
    label = "Your location";
  if (!(await allow("geocode", 40, 3600)))
    return Response.json({ error: "Too many lookups. Try again in an hour." }, { status: 429 });
  if (q) {
    const full = /\b(tx|texas)\b/i.test(q) ? q : `${q}, Katy, TX`;
    try {
      const r = await fetch(
        `https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?benchmark=Public_AR_Current&format=json&address=${encodeURIComponent(full)}`,
        { signal: AbortSignal.timeout(9000), next: { revalidate: 86400 } },
      );
      if (!r.ok) throw 0;
      const m = (await r.json()).result?.addressMatches?.[0];
      if (!m)
        return Response.json(
          { error: "We could not find that address. Include the house number, street and ZIP code." },
          { status: 404 },
        );
      lat = m.coordinates.y;
      lng = m.coordinates.x;
      label = m.matchedAddress;
    } catch {
      return Response.json(
        { error: "The Census Bureau address service is not responding. Try again shortly." },
        { status: 503 },
      );
    }
  } else if (
    !p.get("lat") ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  )
    return Response.json({ error: "Enter an address." }, { status: 400 });
  const { data, error } = await publicDb().rpc("locate", { lat, lng });
  if (error) return Response.json({ error: "Boundary lookup is unavailable." }, { status: 503 });
  return Response.json(
    { label, lat, lng, ...data, zip: data.zip ?? label.match(/(\d{5})$/)?.[1] ?? null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
