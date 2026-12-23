import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { CardPreview, Payback } from "@/components/site/advertise-tools";
import { AskForm } from "@/components/site/ask-form";
import { Band } from "@/components/site/band";
import { Faqs } from "@/components/site/bits";
import { Icon } from "@/components/site/icon";
import { PLAN_EVENT, Plans } from "@/components/site/plans";
import { getCounts, getSettings, getTotal, getZips } from "@/lib/data";
import { PRICES, usd } from "@/lib/pricing";
import { meta } from "@/lib/seo";
export const revalidate = 3600;
export const metadata = meta({
  title: "Advertise With Us: Reach Katy, TX Customers | Explore Katy TX",
  description:
    "Put your Katy, Texas business at the top of its category and on our homepage. See what Featured and Spotlight cost by month or by year.",
  path: "/advertise-with-us/",
});
const STEPS = [
  ["Search", "Find your listing", "Your business may already be here. If not, add it free."],
  ["BadgeCheck", "Claim it", "Show us that you run it. Then you can edit photos, hours and services."],
  ["Megaphone", "Choose a plan", "Send the form below. We reply by email with how to pay."],
  ["Star", "Go to the top", "Your listing gets its Featured mark and moves up."],
];
export default async function P() {
  const [settings, total, cats, zips] = await Promise.all([getSettings(), getTotal(), getCounts(), getZips()]),
    p = { ...PRICES, ...settings.pricing },
    from = p.featured_year,
    COST = [
      { n: "Yelp Upgrade Package", d: "$180 a month", y: 2160 },
      { n: "Yelp Ads", d: "from $150 a month", y: 1800 },
      { n: "Featured on Explore Katy TX", d: "one yearly price", y: from, us: true },
    ],
    top = Math.max(...COST.map((x) => x.y)),
    cta = (
      <a href="#ask" className="btn btn-primary !min-h-13 !px-7 !text-base">
        {`Get featured from ${usd(from)} a year`}
        <ArrowRight className="size-5" aria-hidden />
      </a>
    );
  return (
    <>
      <Band crumbs={[{ label: "Advertise With Us", href: "/advertise-with-us/" }]}>
        <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-extrabold !text-white sm:text-6xl sm:leading-[1.05]">
          Get found first in <span className="text-[#FF6A66]">Katy</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-8">
          People here look for a place to eat, a dentist or a mechanic and start at the top of the list. Featured puts
          your business there.
        </p>
        <div className="mt-8">{cta}</div>
        <p className="mt-4 text-sm">No setup fee and no contract. Stop whenever you like.</p>
      </Band>
      {total > 0 && (
        <div className="border-b border-border bg-white">
          <dl className="wrap grid grid-cols-3 gap-4 py-7 text-center">
            {[
              [total, "businesses listed"],
              [cats.filter((c) => c.n).length, "categories"],
              [zips.length, "Katy ZIP codes"],
            ].map(([n, l]) => (
              <div key={l} className="flex flex-col-reverse justify-end">
                <dt className="text-sm sm:text-base">{l}</dt>
                <dd className="text-3xl font-extrabold text-navy tabular-nums sm:text-4xl">
                  {n.toLocaleString("en-US")}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      <div className="wrap">
        <section className="py-14" id="plans" aria-labelledby="plans-h">
          <h2 id="plans-h" className="text-center text-3xl font-extrabold sm:text-4xl">
            Your listing is free. Pay only to stand out.
          </h2>
          <div className="mt-8">
            <Plans p={p} />
          </div>
        </section>
        <section className="border-t border-border py-14" aria-labelledby="see-h">
          <h2 id="see-h" className="mb-8 text-center text-3xl font-extrabold sm:text-4xl">
            What people see
          </h2>
          <CardPreview />
        </section>
        <section className="border-t border-border py-14" aria-labelledby="pay-h">
          <h2 id="pay-h" className="text-3xl font-extrabold sm:text-4xl">
            When does it pay for itself?
          </h2>
          <p className="mt-3 mb-8 max-w-2xl text-lg leading-8">
            Use your own numbers. This is a simple sum, not a promise of new customers.
          </p>
          <Payback price={from} />
        </section>
      </div>
      <section className="bg-navy py-14 text-[#E6E2DB]" aria-labelledby="cost-h">
        <div className="wrap">
          <h2 id="cost-h" className="text-3xl font-extrabold !text-white sm:text-4xl">
            What a year costs
          </h2>
          <ul className="mt-8 max-w-4xl space-y-6">
            {COST.map((x) => (
              <li key={x.n}>
                <p className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <span>
                    <strong className="text-white">{x.n}</strong>, {x.d}
                  </span>
                  <strong className="text-xl text-white tabular-nums">{usd(x.y)}</strong>
                </p>
                <div className="mt-2 h-3 rounded-full bg-[#303036]" aria-hidden>
                  <div
                    className={`h-3 rounded-full ${x.us ? "bg-[#FA2C34]" : "bg-[#8C8A92]"}`}
                    style={{ width: `${Math.max(3, (x.y / top) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-6 max-w-3xl text-sm leading-6">
            Yelp prices are starting prices for 12 months, as reported by{" "}
            <a
              className="underline"
              href="https://www.webfx.com/blog/ppc/yelp-advertising-costs/"
              rel="nofollow noopener"
            >
              WebFX
            </a>{" "}
            in December 2026. They may change. Yelp reaches more people and sells a different service.
          </p>
        </div>
      </section>
      <div className="wrap">
        <section className="py-14" aria-labelledby="how-h">
          <h2 id="how-h" className="text-3xl font-extrabold sm:text-4xl">
            How it works
          </h2>
          <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([icon, t, d], i) => (
              <li key={t} className="panel p-5">
                <span className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-lg bg-[#FDECEA] text-primary">
                    <Icon name={icon} className="size-6" />
                  </span>
                  <span className="text-3xl font-extrabold text-[#D8D2C6]" aria-hidden>
                    {i + 1}
                  </span>
                </span>
                <h3 className="mt-4 text-lg font-bold">{t}</h3>
                <p className="mt-1 leading-6">{d}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6">
            <Link href="/claim-business/" className="font-semibold text-primary underline underline-offset-2">
              Find and claim your listing
            </Link>
          </p>
        </section>
        <section className="grid gap-10 border-t border-border py-14 lg:grid-cols-[1fr_1.4fr]" id="ask">
          <div>
            <h2 className="text-3xl font-extrabold sm:text-4xl">Ask for a plan</h2>
            <p className="mt-3 text-lg leading-8">
              Tell us which plan you want. We reply by email with the start date and how to pay. Nothing is charged on
              this website.
            </p>
          </div>
          <AskForm
            topic="Plan request"
            label="Plan"
            submit="Send request"
            listen={PLAN_EVENT}
            options={[
              ["Featured, monthly", p.featured_month],
              ["Featured, yearly", p.featured_year],
              ["Spotlight, monthly", p.spotlight_month],
              ["Spotlight, yearly", p.spotlight_year],
            ].map(([l, n]) => ({ value: `${l} (${usd(Number(n))})`, label: `${l} (${usd(Number(n))})` }))}
          />
        </section>
        <Faqs
          items={[
            {
              q: "Is the free listing really free?",
              a: "Yes. There is no trial and no card. It stays online as long as your details are right.",
            },
            {
              q: "Can I pay for better reviews or a higher rating?",
              a: "No. Paid plans never change reviews, ratings or the Verified, Top rated and Editor’s pick badges.",
            },
            {
              q: "Will visitors know that I pay?",
              a: "Yes. Featured businesses carry a Featured mark, and sponsored stories say so at the top.",
            },
            {
              q: "What if several businesses in my category are featured?",
              a: "They all show above standard listings. We do not sell one fixed first place.",
            },
            {
              q: "How do I stop?",
              a: "Send us a message. A plan ends at the close of the month or year you have paid for.",
            },
            {
              q: "Do you promise more customers?",
              a: "No. We show you how many people viewed your listing, called or asked for directions, so you can judge for yourself.",
            },
          ]}
        />
      </div>
    </>
  );
}
