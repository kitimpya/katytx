import { fetchImage } from "@/lib/fetch-image";
import { businessPaths, refreshContent } from "@/lib/refresh";
import { storeImage } from "@/lib/store-image";
import { secretDb } from "@/lib/supabase/server";
/** Called by scripts/start.mjs. Turns one older imported cover into the two sizes, and says whether more are left. */
export async function POST(req: Request) {
  const k = process.env.START_TOKEN,
    db = secretDb();
  if (!k || req.headers.get("x-start-token") !== k) return new Response(null, { status: 404 });
  if (!db) return Response.json({ more: false });
  const { data: old } = await db
    .from("media")
    .select("id,path,url,credit,uploaded_by")
    .like("credit", "Photo:%")
    .not("path", "like", "%-1200.webp")
    .order("id")
    .range(Number(new URL(req.url).searchParams.get("skip")) || 0, 1e6)
    .limit(1)
    .maybeSingle();
  if (!old) return Response.json({ more: false });
  try {
    const pic = await storeImage(db, old.path.split("/")[0], await fetchImage(old.url));
    if ("error" in pic) return Response.json({ more: true, failed: true });
    const { data: used, error } = await db
      .from("businesses")
      .update({ cover_url: pic.url })
      .eq("cover_url", old.url)
      .select("id");
    if (error) return Response.json({ more: true, failed: true });
    // Changing the cover clears its credit. It is the same photo, so the credit goes back.
    if (used.length)
      await db
        .from("businesses")
        .update({ image_credit: old.credit })
        .in(
          "id",
          used.map((x) => x.id),
        );
    await db
      .from("media")
      .update({ path: pic.path, url: pic.url, mime: "image/webp", bytes: pic.bytes })
      .eq("id", old.id);
    // The old file stays: pages made before this still point to it until they renew themselves.
    refreshContent(...(await businessPaths(used.map((x) => x.id))));
    return Response.json({ more: true });
  } catch {
    return Response.json({ more: true, failed: true });
  }
}
