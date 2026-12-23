import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { magic } from "./image-type";
sharp.concurrency(1);
sharp.cache(false);
/** Saves a picture as two WebP files, 1200 and 400 pixels wide, and returns the address of the large one. */
export async function storeImage(
  db: SupabaseClient,
  folder: string,
  buf: Uint8Array,
): Promise<{ url: string; path: string; bytes: number } | { error: string }> {
  if (!magic(buf)) return { error: "Use a JPG, PNG, WebP or AVIF image." };
  const name = `${folder}/${crypto.randomUUID()}`,
    files: [string, Buffer][] = [];
  try {
    const large = await sharp(buf, { limitInputPixels: 50e6, failOn: "none" })
      .rotate()
      .resize({ width: 1200, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 78 })
      .toBuffer();
    files.push([`${name}-1200.webp`, large]);
    files.push([
      `${name}-400.webp`,
      await sharp(large).resize({ width: 400, withoutEnlargement: true }).webp({ quality: 74 }).toBuffer(),
    ]);
  } catch {
    return { error: "That picture could not be read. Try another one." };
  }
  // The small one goes first, so the address we return always has both.
  for (const [path, b] of files.reverse()) {
    const { error } = await db.storage
      .from("media")
      .upload(path, b, { contentType: "image/webp", cacheControl: "31536000" });
    if (error) return { error: "The upload did not finish. Try again." };
  }
  const path = `${name}-1200.webp`;
  return { path, bytes: files[1][1].length, url: db.storage.from("media").getPublicUrl(path).data.publicUrl };
}
/** Both files of a stored picture. */
export const imageFiles = (path: string) =>
  path.endsWith("-1200.webp") ? [path, path.replace(/-1200\.webp$/, "-400.webp")] : [path];
