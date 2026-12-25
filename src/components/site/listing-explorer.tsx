"use client";
import { Grid2X2, List, LocateFixed, Map as MapIcon, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";
import type { Listing } from "@/lib/types";
import { sessionId, track } from "@/lib/track";
import { ListingCard } from "./cards";
import { Empty } from "./bits";
import { MapView } from "./map-view";
type F = {
  q?: string;
  zip?: string;
  hood?: string;
  open?: boolean;
  price: number[];
  rating?: string;
  miles?: string;
  access: string[];
  sort: string;
};
const SIZE = 24,
  ACCESS = ["Wheelchair accessible"];
type Props = {
  initial: { total: number; rows: Listing[] };
  base: Record<string, string>;
  path?: string;
  page?: number;
  hoods?: { slug: string; name: string }[];
  start?: Partial<F>;
  empty?: React.ReactNode;
  fixedHood?: boolean;
};
export function ListingExplorer({ initial, base, path, page = 1, hoods = [], start, empty, fixedHood }: Props) {
  const blank = useMemo<F>(() => ({ price: [], access: [], sort: "best", ...start }), [start]);
  const [f, setF] = useState<F>(blank),
    [data, setData] = useState(initial),
    [pg, setPg] = useState(page),
    [view, setView] = useState<"grid" | "list" | "map">("grid"),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState(""),
    [more, setMore] = useState(false),
    [pos, setPos] = useState<{ lat: number; lng: number } | null>(null),
    [touched, setTouched] = useState(false),
    seq = useRef(0);
  const load = useCallback(
    async (nf: F, p: number, at: typeof pos, lim = SIZE) => {
      setTouched(true);
      setBusy(true);
      setErr("");
      const n = ++seq.current,
        s = new URLSearchParams(base);
      for (const [k, v] of Object.entries({
        q: nf.q,
        zip: nf.zip,
        hood: nf.hood,
        open: nf.open ? "1" : "",
        price: nf.price.join(","),
        rating: nf.rating,
        miles: nf.miles,
        access: nf.access.join(","),
        sort: nf.sort,
        lat: at?.lat,
        lng: at?.lng,
        page: p,
        lim,
        sid: sessionId(),
      }))
        if (v) s.set(k, String(v));
      try {
        const r = await fetch("/api/search/?" + s);
        if (!r.ok) throw 0;
        const d = await r.json();
        if (n === seq.current) setData(d);
      } catch {
        if (n === seq.current) setErr("Results could not be loaded. Check your connection and try again.");
      }
      if (n === seq.current) setBusy(false);
    },
    [base],
  );
  const change = (x: Partial<F>, at = pos) => {
    const nf = { ...f, ...x };
    setF(nf);
    setPg(1);
    load(nf, 1, at, view === "map" ? 100 : SIZE);
  };
  const locate = () =>
    navigator.geolocation?.getCurrentPosition(
      (p) => {
        const at = { lat: p.coords.latitude, lng: p.coords.longitude };
        setPos(at);
        change({ sort: "distance" }, at);
      },
      () => setErr("Location is off. Allow it in your browser to sort by distance."),
      { timeout: 8000 },
    );
  const setV = (v: typeof view) => {
    setView(v);
    if (v === "map" && data.rows.length < data.total) load(f, 1, pos, 100);
  };
  const pages = Math.ceil(data.total / SIZE),
    dirty = JSON.stringify(f) !== JSON.stringify(blank),
    linkMode = path && !dirty && !pos;
  const n = [f.open, f.zip, f.hood && !fixedHood, f.price.length, f.rating, f.miles, f.access.length].filter(
    Boolean,
  ).length;
  if (!initial.total && !dirty && !touched) return <>{empty}</>;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="chip" aria-pressed={!!f.open} onClick={() => change({ open: !f.open })}>
          Open now
        </button>
        <button type="button" className="chip" aria-pressed={!!pos} onClick={locate}>
          <LocateFixed className="size-4" aria-hidden />
          Near me
        </button>
        <button type="button" className="chip" aria-expanded={more} onClick={() => setMore(!more)}>
          <SlidersHorizontal className="size-4" aria-hidden />
          Filters{n ? ` (${n})` : ""}
        </button>
        <label className="ml-auto flex items-center gap-2 text-sm">
          <span className="hidden sm:inline">Sort by</span>
          <select
            aria-label="Sort by"
            className="field !h-10 !w-auto"
            value={f.sort}
            onChange={(e) => change({ sort: e.target.value })}
          >
            <option value="best">Best match</option>
            <option value="name">Name</option>
            <option value="rating">Rating</option>
            <option value="newest">Newest</option>
            {pos && <option value="distance">Distance</option>}
          </select>
        </label>
        <div className="flex rounded-lg border border-input bg-white p-0.5" role="group" aria-label="View">
          {(
            [
              ["grid", Grid2X2],
              ["list", List],
              ["map", MapIcon],
            ] as const
          ).map(([v, I]) => (
            <button
              key={v}
              type="button"
              aria-label={`${v} view`}
              aria-pressed={view === v}
              onClick={() => setV(v)}
              className="grid size-9 place-items-center rounded-md aria-pressed:bg-navy aria-pressed:text-white"
            >
              <I className="size-4" />
            </button>
          ))}
        </div>
      </div>
      {more && (
        <div className="panel mt-3 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-5">
          {!base.zip && (
            <label className="text-sm font-medium">
              ZIP code
              <select className="field mt-1" value={f.zip ?? ""} onChange={(e) => change({ zip: e.target.value })}>
                <option value="">Any</option>
                {["77449", "77450", "77493", "77494"].map((z) => (
                  <option key={z}>{z}</option>
                ))}
              </select>
            </label>
          )}
          {!fixedHood && hoods.length > 0 && (
            <label className="text-sm font-medium">
              Neighborhood
              <select className="field mt-1" value={f.hood ?? ""} onChange={(e) => change({ hood: e.target.value })}>
                <option value="">Any</option>
                {hoods.map((h) => (
                  <option key={h.slug} value={h.slug}>
                    {h.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="text-sm font-medium">
            Rating
            <select className="field mt-1" value={f.rating ?? ""} onChange={(e) => change({ rating: e.target.value })}>
              <option value="">Any</option>
              <option value="4">4 stars and up</option>
              <option value="3">3 stars and up</option>
            </select>
          </label>
          <label className="text-sm font-medium">
            Distance
            <select
              className="field mt-1"
              disabled={!pos}
              value={f.miles ?? ""}
              onChange={(e) => change({ miles: e.target.value })}
            >
              <option value="">{pos ? "Any" : "Turn on Near me"}</option>
              {[1, 3, 5, 10].map((m) => (
                <option key={m} value={m}>
                  Within {m} mi
                </option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend className="text-sm font-medium">Price</legend>
            <div className="mt-1 flex gap-1.5">
              {[1, 2, 3, 4].map((p) => (
                <button
                  key={p}
                  type="button"
                  className="chip !px-2.5"
                  aria-pressed={f.price.includes(p)}
                  aria-label={`Price level ${p}`}
                  onClick={() =>
                    change({ price: f.price.includes(p) ? f.price.filter((x) => x !== p) : [...f.price, p] })
                  }
                >
                  {"$".repeat(p)}
                </button>
              ))}
            </div>
          </fieldset>
          {ACCESS.map((a) => (
            <label key={a} className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-5 accent-[#CF1820]"
                checked={f.access.includes(a)}
                onChange={(e) =>
                  change({ access: e.target.checked ? [...f.access, a] : f.access.filter((x) => x !== a) })
                }
              />
              {a}
            </label>
          ))}
          {dirty && (
            <button
              type="button"
              className="btn btn-outline self-end"
              onClick={() => {
                setPos(null);
                setF(blank);
                setPg(1);
                load(blank, 1, null);
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      )}
      <h2 className="sr-only">Results</h2>
      <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
        {busy
          ? "Updating…"
          : `${data.total.toLocaleString("en-US")} result${data.total === 1 ? "" : "s"}${pages > 1 && view !== "map" ? `, page ${pg} of ${pages}` : ""}`}
      </p>
      {err && (
        <p role="alert" className="mt-2 rounded-lg bg-[#FDECEA] px-4 py-3 text-sm text-[#8C1D18]">
          {err}
        </p>
      )}
      <div className={`mt-3 ${busy ? "opacity-60" : ""}`}>
        {!data.rows.length ? (
          <Empty title="No places match">
            Try fewer filters, check the spelling, or <Link href="/directory/">browse all categories</Link>. Know a
            place we are missing? <Link href="/add-business/">Suggest it</Link>.
          </Empty>
        ) : view === "map" ? (
          <MapView
            now
            className="h-[560px]"
            points={data.rows
              .filter((r) => r.latitude)
              .map((r) => ({
                n: r.name,
                u: `/business/${r.slug}/`,
                c: r.category,
                y: r.latitude!,
                x: r.longitude!,
                a: r.address,
                i: r.category_icon,
                g: r.section === "restaurants" ? "Restaurants" : r.section === "shopping" ? "Shopping" : "Services",
              }))}
          />
        ) : (
          <div className={view === "grid" ? "grid gap-4 md:grid-cols-2 xl:grid-cols-3" : "grid gap-3"}>
            {data.rows.map((b) => (
              <ListingCard key={b.id} b={b} list={view === "list"} />
            ))}
          </div>
        )}
      </div>
      {pages > 1 && view !== "map" && (
        <nav aria-label="Pages" className="mt-7 flex flex-wrap justify-center gap-2">
          {Array.from({ length: pages }, (_, i) => i + 1)
            .filter((p) => p === 1 || p === pages || Math.abs(p - pg) < 3)
            .map((p, i, a) => (
              <span key={p} className="flex items-center gap-2">
                {i > 0 && p - a[i - 1] > 1 && <span aria-hidden>…</span>}
                {linkMode ? (
                  <Link
                    className="chip"
                    aria-current={p === pg ? "page" : undefined}
                    href={p === 1 ? path! : `${path}page/${p}/`}
                  >
                    {p}
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="chip"
                    aria-current={p === pg ? "page" : undefined}
                    onClick={() => {
                      setPg(p);
                      load(f, p, pos);
                      track("pagination", { label: String(p) });
                      window.scrollTo({ top: 200 });
                    }}
                  >
                    {p}
                  </button>
                )}
              </span>
            ))}
        </nav>
      )}
    </div>
  );
}
