import Link from "@/components/dash/link";
import { deleteOwnReview } from "@/app/actions/member";
import { Act } from "@/components/dash/action";
import { Head, None, Pill } from "@/components/dash/kit";
import { ReviewEdit } from "@/components/dash/review-edit";
import { requireUser } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { userDb } from "@/lib/supabase/server";
export const metadata = { title: "My Reviews" };
export default async function P() {
  const me = await requireUser(),
    { data } = await (
      await userDb()
    )
      .from("reviews")
      .select("*,businesses(id,name,slug)")
      .eq("user_id", me.id)
      .order("created_at", { ascending: false });
  return (
    <>
      <Head title="My Reviews" sub="An edited review is checked again before it reappears." />
      {data?.length ? (
        <ul className="space-y-3">
          {data.map((r) => {
            const b = r.businesses as unknown as { id: string; name: string; slug: string };
            return (
              <li key={r.id} className="panel p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <Link className="font-bold text-primary" href={`/business/${b.slug}/`}>
                    {b.name}
                  </Link>
                  <span>{r.rating}/5</span>
                  <Pill s={r.status} />
                  <span className="text-sm text-muted-foreground">{fmtDate(r.created_at)}</span>
                </div>
                {r.title && <p className="mt-2 font-semibold">{r.title}</p>}
                <p className="mt-1 whitespace-pre-line">{r.body}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <ReviewEdit biz={b.id} name={b.name} initial={{ rating: r.rating, title: r.title, body: r.body }} />
                  <Act
                    small
                    danger
                    confirm="Delete your review? This cannot be undone."
                    done="Deleted"
                    run={deleteOwnReview.bind(null, r.id)}
                  >
                    Delete
                  </Act>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <None>
          You have not written a review yet. <Link href="/restaurants/">Find a place you know</Link>
        </None>
      )}
    </>
  );
}
