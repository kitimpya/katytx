import Link from "@/components/dash/link";
import { notFound } from "next/navigation";
import { deleteOwned, setInquiry } from "@/app/actions/member";
import { Act } from "@/components/dash/action";
import { GalleryEditor, HoursEditor, ServicesEditor } from "@/components/dash/business-extras";
import { Bars, Download, Trend } from "@/components/dash/charts";
import { Card, Head, None, Pill, Stat, Bad } from "@/components/dash/kit";
import { OfferForm, OwnerEventForm, OwnerImages, OwnerInfo, ReplyBox } from "@/components/dash/owner-forms";
import { ParamSelect, RangeForm } from "@/components/dash/range-form";
import { fmtDate, num } from "@/lib/format";
import { owned } from "@/lib/owner";
import { change, previous, span } from "@/lib/ranges";
import type { Loc } from "@/lib/types";
const T: Record<string, string> = {
  list: "My Businesses",
  information: "Business Information",
  photos: "Photos and Gallery",
  services: "Products and Services",
  hours: "Opening Hours",
  reviews: "Reviews",
  events: "Events",
  offers: "Special Offers",
  inquiries: "Customer Inquiries",
  analytics: "Performance Analytics",
};
export default async function P({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { section: s } = await params,
    sp = await searchParams;
  if (!Object.hasOwn(T, s)) notFound();
  const { list, cur, db } = await owned(sp.business);
  if (!cur)
    return (
      <>
        <Head title={T[s]} />
        <None>
          You do not manage a business yet. <Link href="/claim-business/">Claim your listing</Link>
        </None>
      </>
    );
  const head = (
    <Head title={T[s]} sub={s === "list" ? undefined : cur.name}>
      {s !== "list" && list.length > 1 && (
        <ParamSelect
          name="business"
          label="Business"
          options={list.map((b) => [
            b.id,
            `${b.name}${b.business_locations?.[0]?.address ? `, ${b.business_locations[0].address}` : ""}`,
          ])}
        />
      )}
      {s !== "list" && cur.status === "published" && (
        <Link className="btn btn-outline self-end" href={`/business/${cur.slug}/`} target="_blank">
          View listing
        </Link>
      )}
    </Head>
  );
  if (s === "list")
    return (
      <>
        {head}
        <ul className="panel divide-y divide-border">
          {list.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div>
                <strong className="text-lg text-navy">{b.name}</strong> <Pill s={b.status} />
                <p className="text-sm text-muted-foreground">
                  {b.business_locations.find((l) => l.is_primary)?.address ?? "No street address yet"}
                  {b.rating_count ? `. ${Number(b.rating_avg).toFixed(1)} from ${b.rating_count} reviews` : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  ["information", "Edit"],
                  ["photos", "Photos"],
                  ["hours", "Hours"],
                  ["analytics", "Statistics"],
                ].map(([k, l]) => (
                  <Link
                    key={k}
                    className="btn btn-outline !min-h-9 !px-3"
                    href={`/dashboard/business/${k}/?business=${b.id}`}
                  >
                    {l}
                  </Link>
                ))}
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm">
          Have another location?{" "}
          <Link className="font-semibold text-primary underline" href="/claim-business/">
            Claim it
          </Link>{" "}
          or{" "}
          <Link className="font-semibold text-primary underline" href="/add-business/">
            add it
          </Link>
          .
        </p>
      </>
    );
  if (s === "information" || s === "photos") {
    const [{ data: b }, { data: c }, { data: im }, { data: l }, { data: pend }] = await Promise.all([
      db.from("businesses").select("*").eq("id", cur.id).single(),
      db.from("categories").select("id,name,section").order("name"),
      db.from("business_images").select("url,alt").eq("business_id", cur.id).order("sort"),
      db
        .from("business_locations")
        .select("address,city,zip_code")
        .eq("business_id", cur.id)
        .eq("is_primary", true)
        .maybeSingle(),
      db
        .from("submissions")
        .select("id")
        .eq("business_id", cur.id)
        .eq("kind", "business_change")
        .eq("status", "pending")
        .limit(1),
    ]);
    return (
      <>
        {head}
        {s === "information" ? (
          <>
            {!!pend?.length && (
              <p className="mb-4 max-w-4xl rounded-lg bg-[#FFF1D0] px-4 py-3 text-sm text-[#5C3A00]">
                A change request is waiting for our review.
              </p>
            )}
            <OwnerInfo key={cur.id + b!.updated_at} id={cur.id} b={b!} cats={c ?? []} loc={l ?? {}} />
          </>
        ) : (
          <div className="max-w-4xl space-y-5">
            <OwnerImages key={cur.id + b!.updated_at} id={cur.id} b={b!} />
            <GalleryEditor key={cur.id} biz={cur.id} items={im ?? []} />
          </div>
        )}
      </>
    );
  }
  if (s === "services") {
    const { data } = await db
      .from("business_services")
      .select("name,description,price")
      .eq("business_id", cur.id)
      .order("sort");
    return (
      <>
        {head}
        <div className="max-w-4xl">
          <ServicesEditor key={cur.id} biz={cur.id} items={data ?? []} />
        </div>
      </>
    );
  }
  if (s === "hours") {
    const { data } = await db
      .from("business_locations")
      .select("*,business_hours(*)")
      .eq("business_id", cur.id)
      .order("is_primary", { ascending: false });
    return (
      <>
        {head}
        <div className="max-w-3xl space-y-5">
          {(data as Loc[] | null)?.length ? (
            (data as Loc[]).map((l) => (
              <HoursEditor
                key={l.id}
                location={l.id}
                label={data!.length > 1 ? (l.label ?? l.address ?? "") : ""}
                hours={l.business_hours}
              />
            ))
          ) : (
            <None>
              Add your address first, in <Link href="/dashboard/business/information/">Business Information</Link>.
            </None>
          )}
        </div>
      </>
    );
  }
  if (s === "reviews") {
    const { data } = await db
      .from("reviews")
      .select("*,review_replies(body,status)")
      .eq("business_id", cur.id)
      .eq("status", "approved")
      .order("created_at", { ascending: false });
    return (
      <>
        {head}
        {data?.length ? (
          <ul className="space-y-3">
            {data.map((r) => {
              const y = (Array.isArray(r.review_replies) ? r.review_replies[0] : r.review_replies) as
                { body: string; status: string } | undefined;
              return (
                <li key={r.id} className="panel p-5">
                  <p>
                    <strong className="text-navy">{r.rating}/5</strong> from {r.author_name}, {fmtDate(r.created_at)}
                  </p>
                  {r.title && <p className="mt-2 font-semibold">{r.title}</p>}
                  <p className="mt-1 whitespace-pre-line">{r.body}</p>
                  <ReplyBox review={r.id} initial={y?.body} status={y?.status} />
                </li>
              );
            })}
          </ul>
        ) : (
          <None>No published reviews yet. Ask happy customers to write one on your page. Never pay for reviews.</None>
        )}
      </>
    );
  }
  if (s === "events" || s === "offers") {
    const { data } =
      s === "events"
        ? await db
            .from("events")
            .select("id,title,slug,status,event_occurrences(starts_at)")
            .eq("business_id", cur.id)
            .order("created_at", { ascending: false })
        : await db
            .from("deals")
            .select("id,title,slug,status,kind,ends_on")
            .eq("business_id", cur.id)
            .order("created_at", { ascending: false });
    type X = {
      id: string;
      title: string;
      status: string;
      ends_on?: string | null;
      event_occurrences?: { starts_at: string }[];
    };
    return (
      <>
        {head}
        <div className="max-w-4xl space-y-5">
          {!!data?.length && (
            <Card title={s === "events" ? "Your events" : "Your offers"}>
              <ul className="divide-y divide-border">
                {(data as unknown as X[]).map((x) => (
                  <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <span>
                      <strong className="text-navy">{x.title}</strong>
                      <span className="block text-sm text-muted-foreground">
                        {x.event_occurrences?.[0]
                          ? fmtDate(x.event_occurrences[0].starts_at)
                          : x.ends_on
                            ? `Ends ${fmtDate(x.ends_on)}`
                            : ""}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <Pill s={x.status} />
                      <Act
                        small
                        danger
                        confirm={`Delete “${x.title}”?`}
                        done="Deleted"
                        run={deleteOwned.bind(null, s === "events" ? "events" : "deals", x.id)}
                      >
                        Delete
                      </Act>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {s === "offers" ? (
            <OfferForm key={cur.id} biz={cur.id} />
          ) : (
            <>
              <h2 className="text-lg font-bold">Add an event</h2>
              <OwnerEventForm key={cur.id} biz={cur.id} />
            </>
          )}
        </div>
      </>
    );
  }
  if (s === "inquiries") {
    const { data } = await db
      .from("inquiries")
      .select("*")
      .eq("business_id", cur.id)
      .order("created_at", { ascending: false })
      .limit(200);
    return (
      <>
        {head}
        {data?.length ? (
          <ul className="space-y-3">
            {data.map((x) => (
              <li key={x.id} className="panel p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <strong className="text-navy">{x.name}</strong>
                  <Pill s={x.status} />
                  <span className="text-sm text-muted-foreground">{fmtDate(x.created_at)}</span>
                </div>
                <p className="mt-2 whitespace-pre-line">{x.message}</p>
                <p className="mt-2 text-sm">
                  {x.email}
                  {x.phone && `, ${x.phone}`}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    className="btn btn-primary !min-h-9 !px-3"
                    href={`mailto:${x.email}?subject=${encodeURIComponent(`Your message to ${cur.name}`)}`}
                  >
                    Reply by email
                  </a>
                  {x.status !== "replied" && (
                    <Act small run={setInquiry.bind(null, x.id, "replied")}>
                      Mark replied
                    </Act>
                  )}
                  {x.status !== "archived" && (
                    <Act small run={setInquiry.bind(null, x.id, "archived")} done="Archived">
                      Archive
                    </Act>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <None>No messages yet. Customers can write to you from your listing page.</None>
        )}
      </>
    );
  }
  const w = span(sp.range, sp.from, sp.to),
    pv = previous(w),
    cmp = sp.compare !== "0",
    [a, z] = await Promise.all([
      db.rpc("owner_report", { biz: cur.id, d_from: w.from, d_to: w.to }),
      cmp ? db.rpc("owner_report", { biz: cur.id, d_from: pv.from, d_to: pv.to }) : null,
    ]);
  if (a.error)
    return (
      <>
        {head}
        <Bad m={a.error.message} />
      </>
    );
  const r = a.data as Record<string, number> & {
      daily: { d: string; views: number; actions: number }[];
      locations: { label: string; n: number }[];
    },
    p = z?.data as Record<string, number> | null | undefined,
    K: [string, string][] = [
      ["views", "Profile views"],
      ["visitors", "Unique visitors"],
      ["website", "Website clicks"],
      ["phone", "Phone clicks"],
      ["directions", "Directions requests"],
      ["booking", "Booking clicks"],
      ["saves", "Saves"],
      ["inquiries", "Inquiries"],
    ];
  return (
    <>
      {head}
      <RangeForm from={w.from} to={w.to}>
        <Download
          name={`${cur.slug}-${w.from}-to-${w.to}`}
          sections={[
            ["Totals", K.map(([k, l]) => ({ label: l, n: r[k] }))],
            ["Daily views", r.daily.map((d) => ({ label: d.d, n: d.views }))],
            ["Daily actions", r.daily.map((d) => ({ label: d.d, n: d.actions }))],
          ]}
        />
      </RangeForm>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {K.map(([k, l]) => (
          <Stat key={k} label={l} value={num(r[k])} delta={p ? change(r[k], p[k]) : null} />
        ))}
        <Stat label="Reviews" value={num(r.reviews)} hint="All time" />
        <Stat label="Average rating" value={r.rating ? Number(r.rating).toFixed(1) : "None yet"} hint="All time" />
      </div>
      <div className="mt-5 grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Card title="Views and actions">
          <Trend
            data={r.daily}
            series={[
              ["views", "Profile views"],
              ["actions", "Calls, clicks and directions"],
            ]}
          />
        </Card>
        <Card title="Directions by location">
          <Bars rows={r.locations} />
        </Card>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        Visitors who ask not to be tracked are not counted, so real figures are a little higher.
      </p>
    </>
  );
}
