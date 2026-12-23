"use client";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { usd } from "@/lib/pricing";
import { Icon } from "./icon";
/** Works out what new customers would bring, from the numbers the owner types. */
export function Payback({ price }: { price: number }) {
  const [n, setN] = useState(6),
    [sale, setSale] = useState(40),
    worth = n * (Number.isFinite(sale) ? sale : 0),
    need = sale > 0 ? Math.ceil(price / sale) : 0;
  return (
    <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
      <div className="panel p-6 sm:p-8">
        <label htmlFor="pb-n" className="font-bold text-navy">
          New customers in a year
        </label>
        <p className="mt-2 text-5xl font-extrabold text-navy tabular-nums">{n}</p>
        <input
          id="pb-n"
          type="range"
          min={1}
          max={60}
          value={n}
          onChange={(e) => setN(Number(e.target.value))}
          className="mt-4 h-11 w-full accent-[#CF1820]"
        />
        <label htmlFor="pb-s" className="mt-4 block font-bold text-navy">
          What one customer usually spends with you
        </label>
        <div className="relative mt-2 max-w-48">
          <span className="absolute top-2.5 left-3.5 font-semibold" aria-hidden>
            $
          </span>
          <input
            id="pb-s"
            type="number"
            min={1}
            max={100000}
            inputMode="decimal"
            className="field !pl-8"
            value={Number.isNaN(sale) ? "" : sale}
            onChange={(e) => setSale(e.target.valueAsNumber)}
          />
        </div>
      </div>
      <div
        className="flex flex-col justify-between gap-6 rounded-xl bg-navy p-6 text-[#E6E2DB] sm:p-8"
        aria-live="polite"
      >
        <dl className="space-y-5">
          <div>
            <dt>Those customers would bring</dt>
            <dd className="text-4xl font-extrabold text-white tabular-nums">{usd(worth)}</dd>
          </div>
          <div>
            <dt>Featured for a year costs</dt>
            <dd className="text-4xl font-extrabold text-white tabular-nums">{usd(price)}</dd>
          </div>
        </dl>
        <p className="border-t border-[#3A3A40] pt-5 font-semibold text-white">
          {need > 0
            ? `${need} ${need === 1 ? "customer pays" : "customers pay"} for the year.`
            : "Type what a customer usually spends."}
        </p>
      </div>
    </div>
  );
}
type Hit = { label: string; sublabel: string; href: string };
/** Shows the owner's own listing as a standard and as a featured one. */
export function CardPreview() {
  const [q, setQ] = useState(""),
    [hits, setHits] = useState<Hit[] | null>(null),
    [b, setB] = useState<Hit>({ label: "Your Business", sublabel: "Your address, Katy, TX", href: "" });
  useEffect(() => {
    if (q.trim().length < 2) return;
    const ac = new AbortController(),
      t = setTimeout(() => {
        fetch(`/api/badges/?q=${encodeURIComponent(q.trim())}`, { signal: ac.signal })
          .then((r) => (r.ok ? r.json() : []))
          .then(setHits)
          .catch(() => {});
      }, 180);
    return () => {
      clearTimeout(t);
      ac.abort();
    };
  }, [q]);
  return (
    <>
      <div className="mx-auto max-w-xl">
        <label htmlFor="see" className="font-bold text-navy">
          See it with your own listing
        </label>
        <div className="relative mt-2">
          <Search className="pointer-events-none absolute top-3.5 left-3.5 size-5 text-muted-foreground" aria-hidden />
          <input
            id="see"
            className="field !h-12 !pl-11 !text-base"
            placeholder="Business name"
            autoComplete="off"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              if (e.target.value.trim().length < 2) setHits(null);
            }}
          />
        </div>
        {hits && (
          <ul
            className="mt-2 divide-y divide-border rounded-lg border border-border bg-white"
            aria-label="Businesses found"
          >
            {hits.map((h) => (
              <li key={h.href}>
                <button
                  type="button"
                  className="min-h-11 w-full px-3 py-2 text-left text-sm hover:bg-muted"
                  onClick={() => {
                    setB(h);
                    setHits(null);
                    setQ("");
                  }}
                >
                  <strong className="text-navy">{h.label}</strong>, {h.sublabel}
                </button>
              </li>
            ))}
            {!hits.length && <li className="px-3 py-2 text-sm">No listing has that name yet. Adding one is free.</li>}
          </ul>
        )}
      </div>
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-2">
        <figure>
          <figcaption className="mb-3 font-bold text-navy">Standard listing, free</figcaption>
          <div className="space-y-3">
            {[0, 1].map((i) => (
              <div key={i} className="panel h-16 bg-muted" aria-hidden />
            ))}
            <div className="panel flex gap-4 p-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                <Icon name="Store" className="size-6" />
              </span>
              <span className="min-w-0">
                <span className="block font-bold break-words text-navy">{b.label}</span>
                <span className="block text-sm">{b.sublabel}</span>
              </span>
            </div>
          </div>
        </figure>
        <figure>
          <figcaption className="mb-3 font-bold text-navy">Featured listing, at the top</figcaption>
          <div className="space-y-3">
            <div className="flex gap-4 rounded-xl border-2 border-primary bg-white p-4 shadow-[0_10px_30px_-12px_rgba(207,24,32,.4)]">
              <span className="grid size-16 shrink-0 place-items-center rounded-lg bg-[#FBEAE8] text-primary">
                <Icon name="Store" className="size-8" />
              </span>
              <span className="min-w-0">
                <span className="inline-flex items-center gap-1 rounded-full bg-navy px-2.5 py-1 text-xs font-bold text-white">
                  <Icon name="Star" className="size-3.5" />
                  Featured
                </span>
                <span className="mt-1.5 block text-lg leading-6 font-extrabold break-words text-navy">{b.label}</span>
                <span className="block text-sm">{b.sublabel}</span>
              </span>
            </div>
            {[0, 1].map((i) => (
              <div key={i} className="panel h-16 bg-muted" aria-hidden />
            ))}
          </div>
        </figure>
      </div>
    </>
  );
}
