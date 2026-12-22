import { searchLive } from "@/lib/data";
import { secretDb } from "@/lib/supabase/server";
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams,
    s = (k: string, n = 80) => p.get(k)?.trim().slice(0, n) || undefined,
    f = (k: string) => {
      const v = Number(p.get(k));
      return p.get(k) && Number.isFinite(v) ? v : undefined;
    };
  const lim = Math.min(Math.max(f("lim") ?? 24, 1), 100),
    page = Math.min(Math.max(Math.trunc(f("page") ?? 1), 1), 200),
    price = p
      .get("price")
      ?.split(",")
      .map(Number)
      .filter((x) => x >= 1 && x <= 4),
    access = p.get("access")?.split(",").filter(Boolean).slice(0, 8),
    q = s("q");
  try {
    const d = await searchLive({
      q,
      cat: s("cat"),
      sect: s("sect"),
      zip: s("zip", 5),
      hood: s("hood"),
      lat: f("lat"),
      lng: f("lng"),
      radius_mi: f("miles"),
      open_now: p.get("open") === "1",
      price: price?.length ? price : undefined,
      min_rating: f("rating"),
      access: access?.length ? access : undefined,
      sort: s("sort", 12),
      lim,
      off: (page - 1) * lim,
    });
    const sid = s("sid", 36);
    if (page === 1 && sid && /^[0-9a-f-]{36}$/.test(sid) && (q || s("zip") || s("hood")))
      await secretDb()?.rpc("log_search", {
        sid,
        q: q ?? "",
        n: d.total,
        z: s("zip", 5) ?? null,
        c: s("cat") ?? null,
        h: s("hood") ?? null,
      });
    return Response.json(d, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Search is unavailable right now." }, { status: 503 });
  }
}
