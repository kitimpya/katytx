"use client";
import { Check, Copy, Download, Search, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { COLORS, AWARDS, OPEN, type Design } from "@/lib/badges";
type Biz = { name: string; slug: string; badges: string[] };
const BACK: Record<string, string> = { white: "bg-white", cream: "bg-[#F3EEE3]", dark: "bg-[#26262B]" },
  FIT: Record<string, string> = { white: "cream", cream: "white", dark: "white", red: "white" };
const lookup = (slug: string): Promise<Biz | null> =>
  fetch(`/api/badges/?slug=${encodeURIComponent(slug)}`)
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
function Badge({
  d,
  color,
  back,
  biz,
  site,
}: {
  d: Design;
  color: string;
  back: string;
  biz: Biz | null;
  site: string;
}) {
  const [as, setAs] = useState<"html" | "md">("html"),
    [done, setDone] = useState(false),
    img = `${site}/badges/${d.k}-${color}.svg`,
    to = biz ? `${site}/business/${biz.slug}/${d.k === "reviews" ? "#reviews" : ""}` : `${site}/`,
    code =
      as === "html"
        ? `<a href="${to}"><img src="${img}" alt="${d.alt}" width="${d.w}" height="${d.h}" style="border:0"></a>`
        : `[![${d.alt}](${img})](${to})`,
    name = `${d.l}, ${COLORS.find((c) => c.k === color)!.l}`;
  return (
    <li className="panel flex flex-col overflow-hidden">
      <div className={`grid h-44 place-items-center border-b border-border p-4 ${BACK[back] ?? BACK[FIT[color]]}`}>
        <img src={`/badges/${d.k}-${color}.svg`} alt={d.alt} width={d.w} height={d.h} loading="lazy" />
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-bold">{name}</h3>
        <p className="text-sm text-muted-foreground">{d.d}</p>
        <div className="mt-3 flex gap-1" role="group" aria-label={`Code type for ${name}`}>
          {(
            [
              ["html", "HTML"],
              ["md", "Markdown"],
            ] as const
          ).map(([k, l]) => (
            <button key={k} type="button" className="chip" aria-pressed={as === k} onClick={() => setAs(k)}>
              {l}
            </button>
          ))}
        </div>
        <textarea
          readOnly
          translate="no"
          rows={4}
          value={code}
          aria-label={`Code for ${name}`}
          onFocus={(e) => e.target.select()}
          className="field mt-3 !h-auto resize-none font-mono !text-xs leading-5"
        />
        <div className="mt-auto flex flex-wrap gap-2 pt-3">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              navigator.clipboard
                .writeText(code)
                .then(() => {
                  setDone(true);
                  setTimeout(() => setDone(false), 1800);
                })
                .catch(() => {})
            }
          >
            {done ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            {done ? "Copied" : "Copy code"}
          </button>
          {["png", "svg"].map((e) => (
            <a
              key={e}
              download
              href={`/badges/${d.k}-${color}.${e}`}
              className="btn btn-outline !px-3 uppercase"
              aria-label={`${name}, ${e.toUpperCase()} file`}
            >
              <Download className="size-4" aria-hidden />
              {e}
            </a>
          ))}
        </div>
      </div>
    </li>
  );
}
export function BadgeKit({ site }: { site: string }) {
  const [biz, setBiz] = useState<Biz | null>(null),
    [q, setQ] = useState(""),
    [hits, setHits] = useState<{ label: string; sublabel: string; href: string }[] | null>(null),
    [design, setDesign] = useState("all"),
    [color, setColor] = useState("white"),
    [back, setBack] = useState("fit");
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("business");
    if (s) void lookup(s).then((b) => b && setBiz(b));
  }, []);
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
  const mine = AWARDS.filter((a) => biz?.badges.includes(a.k)),
    all = [...mine, ...OPEN],
    shown = all.filter((d) => design === "all" || d.k === design),
    pick = (label: string, v: string, set: (x: string) => void, o: { k: string; l: string }[]) => (
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold text-navy">{label}</legend>
        <div className="flex flex-wrap gap-1.5">
          {o.map((x) => (
            <button key={x.k} type="button" className="chip" aria-pressed={v === x.k} onClick={() => set(x.k)}>
              {x.l}
            </button>
          ))}
        </div>
      </fieldset>
    );
  return (
    <>
      <div className="panel p-5 sm:p-6">
        {biz ? (
          <div className="flex flex-wrap items-center justify-between gap-3" role="status">
            <p>
              These badges link to <strong className="text-navy">{biz.name}</strong>.{" "}
              {mine.length
                ? `You also hold ${mine.length} awarded ${mine.length === 1 ? "badge" : "badges"}, shown first.`
                : ""}
            </p>
            <button type="button" className="btn btn-outline" onClick={() => setBiz(null)}>
              <X className="size-4" aria-hidden />
              Choose another
            </button>
          </div>
        ) : (
          <div className="max-w-xl">
            <label htmlFor="badge-biz" className="font-bold text-navy">
              Find your business
            </label>
            <p className="mb-2 text-sm text-muted-foreground">
              Your badges will then open your own listing. Badges you were awarded appear here too.
            </p>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-3.5 left-3.5 size-5 text-muted-foreground"
                aria-hidden
              />
              <input
                id="badge-biz"
                className="field !pl-11"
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
              <ul className="mt-2 divide-y divide-border rounded-lg border border-border" aria-label="Businesses found">
                {hits.map((h) => (
                  <li key={h.href}>
                    <button
                      type="button"
                      className="min-h-11 w-full px-3 py-2 text-left text-sm hover:bg-muted"
                      onClick={() =>
                        void lookup(h.href.split("/")[2]).then((b) => {
                          if (b) setBiz(b);
                          setHits(null);
                          setQ("");
                        })
                      }
                    >
                      <strong className="text-navy">{h.label}</strong>, {h.sublabel}
                    </button>
                  </li>
                ))}
                {!hits.length && (
                  <li className="px-3 py-2 text-sm">
                    No listing has that name.{" "}
                    <Link className="font-semibold text-primary underline" href="/add-business/">
                      Add your business
                    </Link>
                  </li>
                )}
              </ul>
            )}
          </div>
        )}
        <div className="mt-5 grid gap-4 border-t border-border pt-5 lg:grid-cols-[1.6fr_1fr_1fr]">
          {pick("Design", design, setDesign, [{ k: "all", l: "All" }, ...all])}
          {pick("Color", color, setColor, [...COLORS])}
          {pick("Preview on", back, setBack, [
            { k: "fit", l: "Best match" },
            { k: "white", l: "White" },
            { k: "cream", l: "Cream" },
            { k: "dark", l: "Dark" },
          ])}
        </div>
      </div>
      <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((d) => (
          <Badge key={d.k} d={d} color={color} back={back} biz={biz} site={site} />
        ))}
      </ul>
    </>
  );
}
