import { z } from "zod";
import { getMe } from "@/lib/auth";
import { blockedHost } from "@/lib/cover-rows";
import { fetchImage } from "@/lib/fetch-image";
import { EXT, magic } from "@/lib/image-type";
import { businessPaths, refreshContent } from "@/lib/refresh";
import { userDb } from "@/lib/supabase/server";
export const maxDuration = 60;
const B = z.object({
  image: z.url({ protocol: /^https$/ }).max(2000),
  host: z.string().regex(/^[a-z0-9.-]{3,120}$/),
  slugs: z
    .array(z.string().regex(/^[a-z0-9-]{1,120}$/))
    .min(1)
    .max(100),
  replace: z.boolean(),
});
/** Copies one picture into our storage and makes it the cover of the businesses it belongs to. */
export async function POST(req: Request) {
  const me = await getMe();
  if (!me?.roles.includes("admin") || (me.mfa && me.aal !== "aal2"))
    return Response.json({ error: "Administrator access required" }, { status: 403 });
  const from = req.headers.get("sec-fetch-site");
  if (from && !["same-origin", "none"].includes(from)) return Response.json({ error: "Blocked" }, { status: 403 });
  const p = B.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "The picture link was not valid." }, { status: 400 });
  const { image, host, slugs, replace } = p.data;
  if (blockedHost(new URL(image).hostname))
    return Response.json({ error: "Pictures from this website cannot be stored." }, { status: 400 });
  const db = await userDb(),
    { data: found, error: e1 } = await db.from("businesses").select("id,name,cover_url").in("slug", slugs);
  if (e1) return Response.json({ error: e1.message }, { status: 500 });
  const todo = found.filter((b) => replace || !b.cover_url),
    kept = found.length - todo.length,
    missing = slugs.length - found.length;
  if (!todo.length) return Response.json({ saved: 0, kept, missing });
  let buf: Uint8Array;
  try {
    buf = await fetchImage(image);
  } catch (e) {
    return Response.json({ error: (e as Error).message || "The picture could not be downloaded." }, { status: 422 });
  }
  const type = magic(buf);
  if (!type) return Response.json({ error: "The link is not a JPG, PNG, WebP or AVIF picture." }, { status: 422 });
  const path = `${me.id}/${crypto.randomUUID()}.${EXT[type]}`,
    up = await db.storage.from("media").upload(path, buf, { contentType: type, cacheControl: "31536000" });
  if (up.error) return Response.json({ error: "The picture could not be stored. Try again." }, { status: 500 });
  const url = db.storage.from("media").getPublicUrl(path).data.publicUrl,
    credit = `Photo: ${host}`;
  await db.from("media").insert({ path, url, mime: type, bytes: buf.length, uploaded_by: me.id, credit });
  let saved = 0;
  for (const b of todo) {
    const { error } = await db
      .from("businesses")
      .update({ cover_url: url, cover_alt: `Photo from ${b.name}`.slice(0, 200), image_credit: credit })
      .eq("id", b.id);
    if (!error) saved++;
  }
  refreshContent(...(await businessPaths(todo.map((b) => b.id))));
  return Response.json({ saved, kept, missing });
}
