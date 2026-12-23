"use client";
import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { usd, type Prices } from "@/lib/pricing";
export const PLAN_EVENT = "ekt-plan";
const PLANS = [
  {
    k: "free",
    n: "Free",
    d: "For every business in Greater Katy.",
    more: "",
    f: [
      "Listing with map, hours, phone and website",
      "Photos, services and answers to common questions",
      "Reply to reviews and receive customer messages",
      "Post offers and events",
      "See how many people viewed and called",
    ],
  },
  {
    k: "featured",
    n: "Featured",
    d: "For businesses that want to be seen first.",
    more: "Everything in Free, and:",
    f: [
      "Shown before standard listings in your categories",
      "A place among the featured businesses on our homepage",
      "Featured business badge on your listing and for your website",
    ],
  },
  {
    k: "spotlight",
    n: "Spotlight",
    d: "For openings, launches and busy seasons.",
    more: "Everything in Featured, and:",
    f: [
      "A story about your business in our guides, marked as sponsored",
      "A mention in every newsletter we send, marked as sponsored",
    ],
  },
] as const;
/** Plan cards with a switch between the monthly and the yearly price. */
export function Plans({ p }: { p: Prices }) {
  const [year, setYear] = useState(true),
    save = Math.max(
      ...[
        [p.featured_month, p.featured_year],
        [p.spotlight_month, p.spotlight_year],
      ].map(([m, y]) => (m ? Math.floor((1 - y / (m * 12)) * 100) : 0)),
    );
  return (
    <>
      <div className="flex justify-center">
        <div role="group" aria-label="Pay by" className="inline-flex rounded-full border border-input bg-white p-1">
          {(
            [
              [false, "Per month"],
              [true, "Per year"],
            ] as const
          ).map(([v, l]) => (
            <button
              key={l}
              type="button"
              aria-pressed={year === v}
              onClick={() => setYear(v)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-[0.95rem] font-bold transition-colors ${year === v ? "bg-navy text-white" : "text-navy hover:bg-muted"}`}
            >
              {l}
              {v && save > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${year ? "bg-[#CDEBD6] text-[#0F4A27]" : "bg-[#E3F3E8] text-ok"}`}
                >
                  Save up to {save}%
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
      <ul className="mt-8 grid gap-5 lg:grid-cols-3">
        {PLANS.map((x) => {
          const m = x.k === "free" ? 0 : p[`${x.k}_month`],
            y = x.k === "free" ? 0 : p[`${x.k}_year`],
            main = x.k === "featured",
            less = m * 12 - y;
          return (
            <li key={x.k} className={`panel flex flex-col p-6 sm:p-7 ${main ? "!border-2 !border-primary" : ""}`}>
              <h3 className="text-2xl font-extrabold">{x.n}</h3>
              <p className="mt-1 text-muted-foreground">{x.d}</p>
              <p className="mt-5 flex items-baseline gap-2" aria-live="polite">
                <span className="text-5xl font-extrabold text-navy tabular-nums">{usd(year ? y : m)}</span>
                {m > 0 && <span className="font-semibold">{year ? "a year" : "a month"}</span>}
              </p>
              <p className="mt-1.5 min-h-6 text-sm">
                {!m ? (
                  "Always free"
                ) : year ? (
                  less > 0 && <strong className="text-ok">{`Save ${usd(less)} a year`}</strong>
                ) : (
                  <span>{`or ${usd(y)} a year`}</span>
                )}
              </p>
              {x.k === "free" ? (
                <Link href="/add-business/" className="btn btn-outline mt-5 !min-h-12">
                  Add your business
                </Link>
              ) : (
                <a
                  href="#ask"
                  className={`btn mt-5 !min-h-12 ${main ? "btn-primary" : "btn-outline"}`}
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent(PLAN_EVENT, {
                        detail: `${x.n}, ${year ? "yearly" : "monthly"} (${usd(year ? y : m)})`,
                      }),
                    )
                  }
                >
                  {`Ask for ${x.n}`}
                </a>
              )}
              <ul className="mt-6 space-y-3 border-t border-border pt-5 text-[0.95rem] leading-6">
                {x.more && <li className="font-semibold text-navy">{x.more}</li>}
                {x.f.map((t) => (
                  <li key={t} className="flex gap-3">
                    <Check className="mt-0.5 size-5 shrink-0 text-ok" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </>
  );
}
