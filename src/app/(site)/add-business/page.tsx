import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { Band } from "@/components/site/band";
import { Empty } from "@/components/site/bits";
import { Icon } from "@/components/site/icon";
import { getCounts, getPage, getSettings, getTotal, getZips } from "@/lib/data";
import { TYPES, inType } from "@/lib/listing-types";
import { meta } from "@/lib/seo";
export const revalidate = 3600;
export async function generateMetadata() {
  const p = await getPage("/add-business/");
  return meta({
    title: p?.seo_title ?? "Add Your Business to the Katy Directory – Free",
    description: p?.meta_description ?? "List your Katy, Texas business for free.",
    path: "/add-business/",
  });
}
const STEPS = [
    ["Pencil", "Tell us the basics", "About four minutes. Your draft saves on this device."],
    ["Eye", "Preview your listing", "See it the way visitors will."],
    ["BadgeCheck", "We review it", "A person checks each listing before it goes live."],
  ],
  GET = [
    ["Store", "Your own page with a map, hours and contacts"],
    ["MessageSquare", "Messages from customers, once you claim it"],
    ["MapPin", "A place in category, ZIP code and map searches"],
    ["Star", "Reviews that we check before they show"],
    ["ChartColumn", "A dashboard with views, calls and direction taps"],
    ["Tag", "Offers, events and jobs you can post any time"],
  ];
export default async function P() {
  const [s, total, zips, cats] = await Promise.all([getSettings(), getTotal(), getZips(), getCounts()]),
    most = TYPES.map((t) => ({ k: t.k, n: cats.filter((c) => inType(t, c)).reduce((a, c) => a + c.n, 0) })).sort(
      (a, b) => b.n - a.n,
    )[0];
  return (
    <>
      <Band crumbs={[{ label: "Add your business", href: "/add-business/" }]} tall>
        <h1 className="mx-auto mt-5 max-w-4xl text-4xl font-extrabold !text-white sm:text-6xl sm:leading-[1.05]">
          Add your business to the <span className="text-[#FF6A66]">Katy directory</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg leading-8">
          It is free. Choose what fits your business, and the rest takes about four minutes.
        </p>
        {total > 0 && (
          <dl className="mx-auto mt-8 grid max-w-2xl grid-cols-3 gap-3">
            {[
              [total.toLocaleString("en-US"), "Businesses listed"],
              [zips.length, "ZIP codes covered"],
              ["Free", "Basic listing"],
            ].map(([n, l]) => (
              <div key={l} className="flex flex-col-reverse justify-end rounded-xl bg-[#29292E] px-2 py-4">
                <dt className="text-xs sm:text-sm">{l}</dt>
                <dd className="text-2xl font-extrabold text-white sm:text-3xl">{n}</dd>
              </div>
            ))}
          </dl>
        )}
      </Band>
      <div className="wrap">
        {!s.rules.business_submissions_open ? (
          <div className="pt-12">
            <Empty title="Submissions are closed for now">Please check back later.</Empty>
          </div>
        ) : (
          <ul className="relative -mt-24 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {TYPES.map((t) => {
              const top = t.k === most?.k && most.n > 0;
              return (
                <li key={t.k} className={t.k === "restaurant" ? "sm:col-span-2 lg:col-span-1" : ""}>
                  <Link
                    href={`/add-business/${t.k}/`}
                    className={`group relative flex h-full flex-col rounded-2xl border bg-white p-5 shadow-[0_12px_30px_-14px_rgba(23,23,26,.35)] transition-colors hover:border-primary ${top ? "border-2 border-primary" : "border-border"}`}
                  >
                    {top && (
                      <span className="absolute -top-3.5 left-4 rounded-full bg-primary px-3 py-1 text-xs font-bold text-white">
                        Most listed
                      </span>
                    )}
                    <span className="grid size-12 place-items-center rounded-xl bg-[#FDECEA] text-primary">
                      <Icon name={t.icon} className="size-6" />
                    </span>
                    <h2 className="mt-4 text-lg font-extrabold">{t.name}</h2>
                    <span className="mt-1 mb-5 block text-sm leading-6">{t.text}</span>
                    <span
                      className={`btn mt-auto !px-3 text-center !whitespace-normal ${top ? "btn-primary" : "btn-teal"}`}
                    >
                      {t.cta}
                      <ArrowRight className="size-4 shrink-0" aria-hidden />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <section className="py-16" aria-labelledby="how">
          <h2 id="how" className="text-center text-3xl font-extrabold sm:text-4xl">
            How it works
          </h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map(([icon, t, d], i) => (
              <li key={t} className="panel flex items-center gap-4 p-5">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-lg font-extrabold text-white">
                  {i + 1}
                </span>
                <span>
                  <strong className="flex items-center gap-2 text-navy">
                    <Icon name={icon} className="size-5 text-primary" />
                    {t}
                  </strong>
                  <span className="text-sm leading-6">{d}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
        <section className="grid items-center gap-10 border-t border-border py-16 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold sm:text-4xl">What you get</h2>
            <ul className="mt-7 grid gap-x-6 gap-y-5 sm:grid-cols-2">
              {GET.map(([icon, t]) => (
                <li key={t} className="flex items-center gap-3.5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#FDECEA] text-primary">
                    <Icon name={icon} className="size-5" />
                  </span>
                  <span className="leading-6">{t}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl bg-navy p-7 text-[#E6E2DB] sm:p-9">
            <h2 className="text-2xl font-extrabold !text-white">How we keep it fair</h2>
            <ul className="mt-6 space-y-5">
              {[
                ["Independent", "Free listings are shown fairly. Paid places always carry a Featured mark."],
                [
                  "Checked by a person",
                  "We read every listing before it goes live, and you can follow it in your account.",
                ],
                ["You stay in control", "Claim your listing to change hours, photos and details whenever you need."],
              ].map(([t, d]) => (
                <li key={t} className="flex gap-3.5">
                  <Check className="mt-0.5 size-6 shrink-0 text-[#FF6A66]" aria-hidden />
                  <span>
                    <strong className="block text-white">{t}</strong>
                    <span className="leading-6">{d}</span>
                  </span>
                </li>
              ))}
            </ul>
            <Link href="/add-business/other/" className="btn btn-primary mt-7 !min-h-12 !px-6">
              Start a free listing
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </section>
        <p className="text-center text-lg">
          Already listed? Find your business and{" "}
          <Link href="/claim-business/" className="font-semibold text-primary underline underline-offset-2">
            claim the listing
          </Link>{" "}
          instead of making a new one.
        </p>
      </div>
    </>
  );
}
