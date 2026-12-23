import { CoverImporter } from "@/components/dash/cover-importer";
import { Head } from "@/components/dash/kit";
import { requireAdmin } from "@/lib/auth";
import { userDb } from "@/lib/supabase/server";
export const metadata = { title: "Cover Photos" };
export default async function P() {
  await requireAdmin();
  const db = await userDb(),
    n = () => db.from("businesses").select("id", { count: "exact", head: true }).eq("status", "published"),
    [{ count: all }, { count: have }] = await Promise.all([n(), n().not("cover_url", "is", null)]);
  return (
    <>
      <Head
        title="Cover Photos"
        sub={`${(have ?? 0).toLocaleString("en-US")} of ${(all ?? 0).toLocaleString("en-US")} businesses have a cover photo. Upload your business file with an Image URL column to add more.`}
      />
      <CoverImporter />
    </>
  );
}
