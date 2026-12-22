import { notFound } from "next/navigation";
import { Favorites } from "@/components/dash/favorites";
import { Head } from "@/components/dash/kit";
import { requireUser } from "@/lib/auth";
import { named } from "@/lib/saved";
import { userDb } from "@/lib/supabase/server";
const T: Record<string, string> = {
  business: "Saved Businesses",
  restaurant: "Saved Restaurants",
  attraction: "Saved Attractions",
  event: "Saved Events",
};
export default async function P({ params }: { params: Promise<{ type?: string[] }> }) {
  const me = await requireUser(),
    t = (await params).type?.[0];
  if (t && !T[t]) notFound();
  const db = await userDb();
  let q = db
    .from("favorites")
    .select("id,item_type,item_id,collection_id,created_at")
    .eq("user_id", me.id)
    .order("created_at", { ascending: false })
    .limit(500);
  if (t) q = q.eq("item_type", t);
  const [{ data }, { data: c }] = await Promise.all([
    q,
    db.from("favorite_collections").select("id,name").eq("user_id", me.id).order("name"),
  ]);
  return (
    <>
      <Head title={t ? T[t] : "My Favorites"} />
      <Favorites items={await named((data ?? []).map((x) => ({ ...x, at: x.created_at })))} cols={c ?? []} />
    </>
  );
}
