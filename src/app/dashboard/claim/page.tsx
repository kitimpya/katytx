import { redirect } from "next/navigation";
import { ClaimForm } from "@/components/dash/claim-form";
import { Head, None } from "@/components/dash/kit";
import { requireUser } from "@/lib/auth";
import { userDb } from "@/lib/supabase/server";
import Link from "@/components/dash/link";
export const metadata = { title: "Claim a Business" };
export default async function P({ searchParams }: { searchParams: Promise<{ business?: string }> }) {
  const id = (await searchParams).business ?? "",
    me = await requireUser(`/dashboard/claim/?business=${id}`);
  if (!/^[0-9a-f-]{36}$/.test(id)) redirect("/claim-business/");
  const db = await userDb(),
    [{ data: b }, { data: c }, { data: o }] = await Promise.all([
      db.from("businesses").select("id,name,claimed,business_locations(address,zip_code)").eq("id", id).maybeSingle(),
      db
        .from("business_claims")
        .select("id")
        .eq("business_id", id)
        .eq("user_id", me.id)
        .in("status", ["pending", "more_info"]),
      db.from("business_owners").select("business_id").eq("business_id", id).eq("user_id", me.id),
    ]);
  if (!b) redirect("/claim-business/");
  if (o?.length) redirect("/dashboard/business/");
  return (
    <>
      <Head title={`Claim ${b.name}`} sub={b.business_locations?.[0]?.address ?? undefined} />
      {c?.length ? (
        <None>
          You already have an open claim for this business. <Link href="/dashboard/submissions/">See its status</Link>
        </None>
      ) : (
        <>
          {b.claimed && (
            <p className="mb-4 max-w-2xl rounded-lg bg-[#FFF1D0] px-4 py-3 text-sm text-[#5C3A00]">
              Someone already manages this listing. You can still send a claim if that is wrong or ownership has
              changed.
            </p>
          )}
          <ClaimForm id={b.id} name={b.name} me={me.name} />
        </>
      )}
    </>
  );
}
