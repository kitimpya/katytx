import { BadgeList, GiveBadge, type Given } from "@/components/dash/badges";
import { Bad, Card, Head } from "@/components/dash/kit";
import Link from "@/components/dash/link";
import { requireAdmin } from "@/lib/auth";
import { userDb } from "@/lib/supabase/server";
export const metadata = { title: "Badges" };
export default async function P() {
  await requireAdmin();
  const { data, error } = await (await userDb()).rpc("admin_badges");
  return (
    <>
      <Head
        title="Badges"
        sub="Give badges to businesses. They show on the listing, and the owner can add them to a website."
      >
        <Link className="btn btn-outline" href="/badge/" target="_blank">
          Public badge page
        </Link>
      </Head>
      <div className="max-w-5xl space-y-5">
        <GiveBadge />
        <Card title="Given badges">
          {error ? <Bad m={error.message} /> : <BadgeList names items={(data ?? []) as Given[]} />}
        </Card>
      </div>
    </>
  );
}
