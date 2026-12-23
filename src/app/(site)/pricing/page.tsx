import { Check, Minus } from "lucide-react";
import Link from "next/link";
import { AskForm } from "@/components/site/ask-form";
import { Faqs, PageHead } from "@/components/site/bits";
import { getSettings } from "@/lib/data";
import { PRICES, usd } from "@/lib/pricing";
import { meta } from "@/lib/seo";
export const revalidate = 3600;
export const metadata = meta({
  title: "Pricing for Katy, TX Business Listings | Explore Katy TX",
  description:
    "A business listing on Explore Katy TX is free. See what the Featured and Spotlight plans add and what they cost by month or by year.",
  path: "/pricing/",
});
const ROWS: [string, boolean, boolean, boolean][] = [
  ["Listing with map, hours, phone and website", true, true, true],
  ["Photos, services and answers to common questions", true, true, true],
  ["Reply to reviews and receive customer messages", true, true, true],
  ["Post offers and events", true, true, true],
  ["See how many people viewed and called", true, true, true],
  ["Free website badges", true, true, true],
  ["A place among the featured businesses on our homepage", false, true, true],
  ["Shown before standard listings in your categories", false, true, true],
  ["Featured business badge on your listing and for your website", false, true, true],
  ["A story about your business in our guides, marked as sponsored", false, false, true],
  ["A mention in every newsletter we send, marked as sponsored", false, false, true],
];
export default async function P() {
  const p = { ...PRICES, ...(await getSettings()).pricing },
    save = (m: number, y: number) => (m * 12 > y ? `Save ${usd(m * 12 - y)} a year` : ""),
    plans = [
      {
        n: "Free",
        d: "For every business in Greater Katy.",
        m: 0,
        y: 0,
        i: 1,
        cta: "Add your business",
        to: "/add-business/",
      },
      {
        n: "Featured",
        d: "For businesses that want to be seen first.",
        m: p.featured_month,
        y: p.featured_year,
        i: 2,
        cta: "Ask for Featured",
        to: "#ask",
      },
      {
        n: "Spotlight",
        d: "For openings, launches and busy seasons.",
        m: p.spotlight_month,
        y: p.spotlight_year,
        i: 3,
        cta: "Ask for Spotlight",
        to: "#ask",
      },
    ];
  return (
    <>
      <PageHead
        crumbs={[{ label: "Pricing", href: "/pricing/" }]}
        h1="Your listing is free. Pay only to stand out."
        intro="No setup fee and no contract. Stop a paid plan whenever you like and keep your free listing."
      />
      <div className="wrap">
        <ul className="grid gap-5 py-10 lg:grid-cols-3">
          {plans.map((x) => (
            <li
              key={x.n}
              className={`panel flex flex-col p-6 sm:p-7 ${x.n === "Featured" ? "!border-2 !border-primary" : ""}`}
            >
              <h2 className="text-2xl font-extrabold">{x.n}</h2>
              <p className="mt-1 text-muted-foreground">{x.d}</p>
              <p className="mt-5 flex items-baseline gap-2">
                <span className="text-5xl font-extrabold text-navy tabular-nums">{usd(x.m)}</span>
                {x.m > 0 && <span className="font-semibold">a month</span>}
              </p>
              <p className="mt-1.5 min-h-6 text-sm">
                {x.m > 0 ? (
                  <>
                    or {usd(x.y)} a year. <strong className="text-ok">{save(x.m, x.y)}</strong>
                  </>
                ) : (
                  "Always free"
                )}
              </p>
              <Link href={x.to} className={`btn mt-5 !min-h-12 ${x.n === "Featured" ? "btn-primary" : "btn-outline"}`}>
                {x.cta}
              </Link>
              <ul className="mt-6 space-y-3 border-t border-border pt-5 text-[0.95rem] leading-6">
                {x.i > 1 && (
                  <li className="font-semibold text-navy">Everything in {x.i === 2 ? "Free" : "Featured"}, and:</li>
                )}
                {ROWS.filter((r) => r[x.i] && (x.i === 1 || !r[x.i - 1])).map(([t]) => (
                  <li key={t} className="flex gap-3">
                    <Check className="mt-0.5 size-5 shrink-0 text-ok" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <section className="border-t border-border py-12" aria-labelledby="compare">
          <h2 id="compare" className="text-3xl font-extrabold">
            Compare plans
          </h2>
          <div className="panel mt-6 overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-[0.95rem]">
              <thead>
                <tr className="border-b border-border">
                  <th scope="col" className="px-5 py-3.5 font-bold text-navy">
                    What you get
                  </th>
                  {plans.map((x) => (
                    <th key={x.n} scope="col" className="w-28 px-3 py-3.5 text-center font-bold text-navy">
                      {x.n}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {ROWS.map(([t, ...on]) => (
                  <tr key={t}>
                    <th scope="row" className="px-5 py-3 font-normal">
                      {t}
                    </th>
                    {on.map((v, i) => (
                      <td key={i} className="px-3 py-3 text-center">
                        {v ? (
                          <Check className="mx-auto size-5 text-ok" aria-label="Included" />
                        ) : (
                          <Minus className="mx-auto size-5 text-[#A39C90]" aria-label="Not included" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="grid gap-10 border-t border-border py-12 lg:grid-cols-[1fr_1.4fr]" id="ask">
          <div>
            <h2 className="text-3xl font-extrabold">Ask for a plan</h2>
            <p className="mt-3 leading-7">
              Tell us which plan you want. We reply by email with the start date and how to pay. Nothing is charged on
              this website.
            </p>
          </div>
          <AskForm
            topic="Plan request"
            label="Plan"
            submit="Send request"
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
              q: "How do I stop?",
              a: "Send us a message. A monthly plan ends at the close of the month you have paid for.",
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
