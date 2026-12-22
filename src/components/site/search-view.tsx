"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Listing } from "@/lib/types";
import { PageHead, TileLink } from "./bits";
import { Icon } from "./icon";
import { ListingExplorer } from "./listing-explorer";
import { LogSearch } from "./log-search";
import { SearchBox } from "./search-box";
import { Grid } from "./wait";
type Hit = { type: string; label: string; sublabel: string; href: string };
type Found = { key: string; data: { total: number; rows: Listing[] }; other: Hit[]; failed?: boolean };
const ICON: Record<string, string> = {
  zip: "MapPin",
  neighborhood: "House",
  attraction: "FerrisWheel",
  school: "GraduationCap",
  event: "CalendarDays",
  category: "Store",
};
export function SearchView({
  hoods,
  cats,
}: {
  hoods: { slug: string; name: string }[];
  cats: { name: string; path: string }[];
}) {
  const p = useSearchParams(),
    s = (k: string) => p.get(k)?.trim().slice(0, 80) || undefined,
    q = s("q"),
    zip = /^\d{5}$/.test(s("zip") ?? "") ? s("zip") : /^\d{5}$/.test(q ?? "") ? q : undefined,
    hood = s("hood"),
    term = zip === q ? undefined : q,
    start = { ...(term ? { q: term } : {}), ...(zip ? { zip } : {}), ...(hood ? { hood } : {}) },
    key = new URLSearchParams(start).toString(),
    [found, setFound] = useState<Found | null>(null),
    [again, setAgain] = useState(0);
  useEffect(() => {
    const stop = new AbortController(),
      get = (u: string) =>
        fetch(u, { signal: stop.signal }).then((r) => {
          if (!r.ok) throw new Error();
          return r.json();
        });
    Promise.all([
      get(`/api/search/?lim=24&${key}`),
      q ? get(`/api/suggest/?q=${encodeURIComponent(q)}`).catch(() => []) : [],
    ])
      .then(([data, hits]) =>
        setFound({ key, data, other: (hits as Hit[]).filter((x) => x.type !== "business").slice(0, 6) }),
      )
      .catch(() => {
        if (!stop.signal.aborted) setFound({ key, data: { total: 0, rows: [] }, other: [], failed: true });
      });
    return () => stop.abort();
  }, [key, q, again]);
  const r = found?.key === key ? found : null;
  return (
    <>
      <PageHead
        crumbs={[{ label: "Search", href: "/search/" }]}
        h1={
          q
            ? `Results for “${q}”`
            : hood
              ? `Businesses in ${hoods.find((h) => h.slug === hood)?.name ?? "this area"}`
              : zip
                ? `Businesses in ${zip}`
                : "Search Katy"
        }
      >
        <div className="mt-5 max-w-2xl">
          <SearchBox key={q} defaultValue={q} autoFocus={!q} />
        </div>
      </PageHead>
      <div className="wrap pt-7">
        {!r ? (
          <div role="status" aria-label="Loading" className="animate-pulse">
            <Grid />
          </div>
        ) : r.failed ? (
          <div role="alert" className="panel p-6">
            <p className="font-semibold">Results could not be loaded. Check your connection and try again.</p>
            <button
              type="button"
              className="btn btn-primary mt-4"
              onClick={() => {
                setFound(null);
                setAgain(again + 1);
              }}
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            {r.other.length > 0 && (
              <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {r.other.map((o) => (
                  <TileLink
                    key={o.href}
                    href={o.href}
                    icon={<Icon name={ICON[o.type] ?? "Map"} />}
                    title={o.label}
                    sub={o.sublabel}
                  />
                ))}
              </div>
            )}
            {q && <LogSearch q={q} />}
            <ListingExplorer
              key={key}
              initial={r.data}
              base={BASE}
              start={start}
              hoods={hoods}
              empty={
                <div className="panel p-6">
                  <h2 className="text-lg font-bold">No businesses match</h2>
                  <p className="mt-1">
                    Check the spelling, try a shorter word, or pick a category. Missing a place?{" "}
                    <Link className="font-semibold text-primary underline" href="/add-business/">
                      Suggest it
                    </Link>
                    .
                  </p>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {cats.map((c) => (
                      <li key={c.path}>
                        <Link className="chip" href={c.path}>
                          {c.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              }
            />
          </>
        )}
      </div>
    </>
  );
}
const BASE = {};
