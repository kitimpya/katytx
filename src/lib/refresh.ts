import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";
import { after } from "next/server";
import { secretDb, userDb } from "./supabase/server";
type Path = string | null | undefined | false;
/**
 * Call after saving public content. The pages named here change at once, and so does the homepage.
 * Every other page keeps answering instantly and updates itself in the background when it is next opened.
 */
export function refreshContent(...paths: Path[]) {
  revalidateTag("content", "max");
  const now = [...new Set(["/", ...paths.filter((p): p is string => Boolean(p))])].slice(0, 60);
  now.forEach((p) => revalidatePath(p.length > 1 ? p.replace(/\/$/, "") : p));
  // Build them again right away, so the next visitor does not wait.
  after(async () => {
    for (const p of now.slice(0, 10))
      await fetch(`http://127.0.0.1:${process.env.PORT || 3000}${p}`, { signal: AbortSignal.timeout(20000) })
        .then((r) => r.arrayBuffer())
        .catch(() => {});
  });
}
/** The public addresses of these businesses, with their main category pages. */
export async function businessPaths(ids: string[]): Promise<string[]> {
  if (!ids.length) return [];
  const { data } = await (secretDb() ?? (await userDb()))
    .from("businesses")
    .select("slug,categories!businesses_primary_category_id_fkey(path)")
    .in("id", ids.slice(0, 50));
  return (data ?? []).flatMap((b) => [
    `/business/${b.slug}/`,
    ...[b.categories].flat().map((c) => (c as { path?: string } | null)?.path ?? ""),
  ]);
}
