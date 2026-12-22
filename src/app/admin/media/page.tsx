import { Head, None } from "@/components/dash/kit";
import { MediaCard, MediaUpload } from "@/components/dash/media-grid";
import { requireAdmin } from "@/lib/auth";
import { userDb } from "@/lib/supabase/server";
export const metadata = { title: "Media Library" };
export default async function P() {
  await requireAdmin();
  const { data } = await (
    await userDb()
  )
    .from("media")
    .select("id,url,alt,credit,bytes")
    .order("created_at", { ascending: false })
    .limit(200);
  return (
    <>
      <Head title="Media Library" sub="Upload only photos you took or have permission to use. Record the credit here.">
        <MediaUpload />
      </Head>
      {data?.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {data.map((m) => (
            <MediaCard key={m.id} m={m} />
          ))}
        </ul>
      ) : (
        <None>No images yet. Upload your first one.</None>
      )}
    </>
  );
}
