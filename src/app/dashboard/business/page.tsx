import {
  BadgeCheck,
  Camera,
  Clock,
  Eye,
  Heart,
  MessageSquare,
  MousePointerClick,
  PenLine,
  Phone,
  Store,
  Tags,
} from "lucide-react";
import Link from "@/components/dash/link";
import { Card, Head, Hero, None, Stat, Steps } from "@/components/dash/kit";
import { fmtDate, num } from "@/lib/format";
import { owned } from "@/lib/owner";
import { change, previous, span } from "@/lib/ranges";
export const metadata = { title: "Business Overview" };
export default async function P() {
  const { list, db } = await owned();
  if (!list.length)
    return (
      <>
        <Head title="Your business" />
        <None>
          You do not manage a business yet. <Link href="/claim-business/">Claim your listing</Link> or{" "}
          <Link href="/add-business/">add a new one</Link>.
        </None>
      </>
    );
  const s = span("30d"),
    pv = previous(s),
    ids = list.map((b) => b.id),
    first = list[0],
    [reps, { data: i }, { data: r }, { data: x }] = await Promise.all([
      Promise.all(
        list.slice(0, 12).map(async (b) => ({
          b,
          a: (await db.rpc("owner_report", { biz: b.id, d_from: s.from, d_to: s.to })).data as Record<
            string,
            number
          > | null,
          p: (await db.rpc("owner_report", { biz: b.id, d_from: pv.from, d_to: pv.to })).data as Record<
            string,
            number
          > | null,
        })),
      ),
      db
        .from("inquiries")
        .select("id,name,message,status,created_at")
        .in("business_id", ids)
        .order("created_at", { ascending: false })
        .limit(5),
      db
        .from("reviews")
        .select("id,rating,body,created_at,review_replies(id)")
        .in("business_id", ids)
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(5),
      db
        .from("businesses")
        .select(
          "id,name,slug,summary,description,phone,website,logo_url,cover_url,verified,status,rating_avg,rating_count,business_locations(address,zip_code,business_hours(id)),business_images(id),business_services(id)",
        )
        .eq("id", first.id)
        .single(),
    ]),
    sum = (k: string, w: "a" | "p" = "a") => reps.reduce((t, r) => t + Number(r[w]?.[k] ?? 0), 0),
    act = (w: "a" | "p" = "a") => sum("website", w) + sum("phone", w) + sum("directions", w) + sum("booking", w),
    daily = [...Array(7).keys()].map((k) =>
      reps.reduce(
        (t, r) => t + Number((r.a?.daily as unknown as { views: number }[] | undefined)?.slice(-7)[k]?.views ?? 0),
        0,
      ),
    );
  const q = `?business=${first.id}`,
    loc = x?.business_locations?.[0],
    steps = x
      ? [
          { label: "Claimed", sub: "It is yours", done: true, icon: Store, href: "/dashboard/business/list/" },
          {
            label: "Description",
            sub: x.description || x.summary ? "Written" : "Say what you do",
            done: !!(x.description || x.summary),
            icon: PenLine,
            href: `/dashboard/business/information/${q}`,
          },
          {
            label: "Contact",
            sub: x.phone ? "Phone added" : "Add your phone",
            done: !!x.phone,
            icon: Phone,
            href: `/dashboard/business/information/${q}`,
          },
          {
            label: "Hours",
            sub: loc?.business_hours?.length ? "Added" : "When are you open?",
            done: !!loc?.business_hours?.length,
            icon: Clock,
            href: `/dashboard/business/hours/${q}`,
          },
          {
            label: "Photos",
            sub: x.cover_url || x.business_images.length ? "Added" : "Add 3 or more",
            done: !!(x.cover_url || x.business_images.length),
            icon: Camera,
            href: `/dashboard/business/photos/${q}`,
          },
          {
            label: "Services",
            sub: x.business_services.length ? `${x.business_services.length} listed` : "List what you sell",
            done: x.business_services.length > 0,
            icon: Tags,
            href: `/dashboard/business/services/${q}`,
          },
          {
            label: "Verified",
            sub: x.verified ? "Checked by us" : "We check this",
            done: x.verified,
            icon: BadgeCheck,
            href: `/dashboard/business/information/${q}`,
          },
        ]
      : [],
    pic = x?.cover_url ?? x?.logo_url;
  return (
    <>
      <div className="grid gap-4 xl:grid-cols-[1.15fr_1fr]">
        <Hero
          image={
            pic ? (
              <img src={pic} alt="" className={x?.cover_url ? "size-full object-cover" : "max-h-40 p-4"} />
            ) : (
              <Store className="size-16 text-primary" aria-hidden />
            )
          }
          tags={[
            list.length > 1 ? `${list.length} listings` : "Business owner",
            x?.verified ? "Verified" : "Not verified yet",
          ]}
          first="Your listing"
          second={first.name}
          line={[
            loc?.address,
            loc?.zip_code,
            x?.rating_count ? `${x.rating_avg} stars from ${x.rating_count}` : "No reviews yet",
          ]
            .filter(Boolean)
            .join(" · ")}
        >
          <Link className="btn bg-navy text-white hover:bg-black" href={`/dashboard/business/information/${q}`}>
            <PenLine className="size-4" aria-hidden />
            Edit listing
          </Link>
          {x?.status === "published" && (
            <Link className="btn btn-outline" href={`/business/${x.slug}/`}>
              View page
            </Link>
          )}
          <Link className="btn btn-outline" href="/dashboard/business/analytics/">
            Full report
          </Link>
        </Hero>
        <div className="grid grid-cols-2 gap-4">
          <Stat
            label="Profile views"
            value={num(sum("views"))}
            delta={change(sum("views"), sum("views", "p"))}
            hint="Last 30 days"
            icon={Eye}
            bars={daily}
          />
          <Stat
            label="Calls and clicks"
            value={num(act())}
            delta={change(act(), act("p"))}
            hint="Last 30 days"
            icon={MousePointerClick}
          />
          <Stat label="Saved by visitors" value={num(sum("saves"))} hint="Last 30 days" icon={Heart} tone="cream" />
          <Stat
            label="Inquiries"
            value={num(sum("inquiries"))}
            hint="Read and reply"
            icon={MessageSquare}
            tone="dark"
            href="/dashboard/business/inquiries/"
          />
        </div>
      </div>
      {steps.length > 0 && (
        <div className="mt-4">
          <Steps
            title="Finish your listing"
            tag={first.name}
            side={`${steps.filter((k) => k.done).length} of ${steps.length} done`}
            steps={steps}
          />
        </div>
      )}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card
          title="My listings"
          action={
            <Link className="text-sm font-semibold text-primary" href="/dashboard/business/list/">
              All
            </Link>
          }
        >
          <ul className="divide-y divide-border">
            {reps.map(({ b, a }) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                <Link className="font-semibold text-primary" href={`/dashboard/business/information/?business=${b.id}`}>
                  {b.name}
                </Link>
                <span className="text-sm text-muted-foreground">{num(a?.views ?? 0)} views</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Latest inquiries">
          {i?.length ? (
            <ul className="divide-y divide-border">
              {i.map((x) => (
                <li key={x.id} className="py-2.5 text-sm">
                  <strong className="text-navy">{x.name}</strong>{" "}
                  <span className="text-muted-foreground">{fmtDate(x.created_at)}</span>
                  <p className="line-clamp-2">{x.message}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">None yet.</p>
          )}
        </Card>
        <Card
          title="Latest reviews"
          action={
            <Link className="text-sm font-semibold text-primary" href="/dashboard/business/reviews/">
              Reply
            </Link>
          }
        >
          {r?.length ? (
            <ul className="divide-y divide-border">
              {r.map((x) => (
                <li key={x.id} className="py-2.5 text-sm">
                  <strong>{x.rating}/5</strong>
                  <p className="line-clamp-2">{x.body}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">None yet.</p>
          )}
        </Card>
      </div>
    </>
  );
}
