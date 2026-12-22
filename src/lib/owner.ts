import "server-only";
import { requireUser } from "./auth";
import { userDb } from "./supabase/server";
/** Businesses the signed-in person owns, and the one they are working on. */
export async function owned(pick?: string) {
  const me = await requireUser("/dashboard/business/"),
    db = await userDb(),
    { data } = await db
      .from("business_owners")
      .select(
        "businesses(id,name,slug,status,verified,rating_avg,rating_count,claimed,business_locations(address,is_primary))",
      )
      .eq("user_id", me.id),
    list = (
      (data ?? []).map((x) => x.businesses) as unknown as {
        id: string;
        name: string;
        slug: string;
        status: string;
        verified: boolean;
        rating_avg: number | null;
        rating_count: number;
        business_locations: { address: string | null; is_primary: boolean }[];
      }[]
    )
      .filter(Boolean)
      .sort((a, b) => a.name.localeCompare(b.name));
  return { me, db, list, cur: list.find((b) => b.id === pick) ?? list[0] ?? null };
}
