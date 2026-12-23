import { CoverImporter } from "@/components/dash/cover-importer";
import { Card, Head } from "@/components/dash/kit";
import { requireAdmin } from "@/lib/auth";
import { GOOGLE_MAP, GOOGLE_PHOTOS, PHOTO_CAP } from "@/lib/google-places";
import { secretDb, userDb } from "@/lib/supabase/server";
export const metadata = { title: "Cover Photos" };
export default async function P() {
  await requireAdmin();
  const db = await userDb(),
    n = () => db.from("businesses").select("id", { count: "exact", head: true }).eq("status", "published"),
    [{ count: all }, { count: have }] = await Promise.all([n(), n().not("cover_url", "is", null)]);
  const month = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }).slice(0, 7),
    { data: used } = (await secretDb()
      ?.from("google_usage")
      .select("hits")
      .eq("month", month)
      .eq("kind", "photo")
      .maybeSingle()) ?? { data: null };
  return (
    <>
      <Head
        title="Cover Photos"
        sub={`${(have ?? 0).toLocaleString("en-US")} of ${(all ?? 0).toLocaleString("en-US")} businesses have a cover photo. Upload your business file with an Image URL column to add more.`}
      />
      <div className="mb-5 max-w-6xl">
        <Card title="Live photos from Google Maps">
          {GOOGLE_PHOTOS ? (
            <p>
              <strong>Connected.</strong> {(used?.hits ?? 0).toLocaleString("en-US")} of{" "}
              {PHOTO_CAP.toLocaleString("en-US")} photos shown this month. At the limit, pages go back to having no
              photo until next month.
              {!GOOGLE_MAP && " Add GOOGLE_EMBED_KEY to show Google’s map on those pages too."}
            </p>
          ) : (
            <p>
              <strong>Not connected.</strong> Business pages without a cover can show a photo straight from Google. Add
              GOOGLE_PLACES_KEY and SUPABASE_SECRET_KEY in HCode, then deploy. The steps are in docs/DEPLOYMENT.md.
            </p>
          )}
          <p className="mt-2 text-sm text-muted-foreground">
            A cover from the owner or from this page always comes first.
          </p>
        </Card>
      </div>
      <CoverImporter />
    </>
  );
}
