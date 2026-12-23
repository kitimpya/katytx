"use client";
import { useState } from "react";
import { saveSetting } from "@/app/actions/admin";
import type { LinkRules } from "@/lib/autolink";
import { Act } from "./action";
import { Bad, Card } from "./kit";
type P = { path: string; title: string; out: string[]; auto: number; vague: string[]; failed?: boolean };
type R = {
  pages: number;
  links: number;
  auto: number;
  weak: { path: string; title: string; n: number }[];
  bad: { p: string; status: number; from: string }[];
  vague: { path: string; words: string }[];
};
/** Lists where only the menu, footer or the page before links to them, so few links are normal. */
const FINE =
  /\/page\/\d+\/$|^\/(privacy-policy|terms-of-service|editorial-policy|about|contact|sitemap|brand|newsletter|advertise-with-us|badge|add-business|claim-business|submit-event)\/$|^\/$/;
export function LinkCheck() {
  const [now, setNow] = useState<string | null>(null),
    [err, setErr] = useState(""),
    [r, setR] = useState<R | null>(null);
  const run = async () => {
    setErr("");
    setR(null);
    setNow("Starting");
    try {
      const pages: P[] = [];
      for (let i = 0, steps = 1; i < steps; i++) {
        const q = await fetch(`/api/admin/links/?step=${i}`),
          d = await q.json();
        if (!q.ok) throw new Error(d.error);
        steps = d.steps;
        pages.push(...d.pages);
        setNow(`${pages.length} of ${d.total} pages read`);
      }
      const into = new Map<string, Set<string>>();
      for (const p of pages) for (const t of p.out) into.set(t, (into.get(t) ?? new Set()).add(p.path));
      const known = new Set(pages.filter((p) => !p.failed).map((p) => p.path)),
        check = [...into.keys()].filter((t) => !known.has(t) && t.endsWith("/")),
        bad: R["bad"] = pages.filter((p) => p.failed).map((p) => ({ p: p.path, status: 0, from: "/sitemap.xml" }));
      for (let i = 0; i < check.length; i += 60) {
        setNow(`Testing links, ${Math.min(i + 60, check.length)} of ${check.length}`);
        const list = check.slice(i, i + 60).filter((p) => /^\/(?:[a-z0-9-]+\/)*$/.test(p)),
          q = await fetch("/api/admin/links/", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(list),
          }),
          d = await q.json();
        if (!q.ok) throw new Error(d.error);
        for (const b of d.bad) bad.push({ ...b, from: [...into.get(b.p)!][0] });
      }
      setR({
        pages: pages.length,
        links: pages.reduce((n, p) => n + p.out.length, 0),
        auto: pages.reduce((n, p) => n + p.auto, 0),
        weak: pages
          .filter((p) => !FINE.test(p.path))
          .map((p) => ({ path: p.path, title: p.title, n: into.get(p.path)?.size ?? 0 }))
          .filter((p) => p.n < 3)
          .sort((a, b) => a.n - b.n),
        bad,
        vague: pages
          .filter((p) => p.vague.length)
          .map((p) => ({ path: p.path, words: [...new Set(p.vague)].join(", ") })),
      });
    } catch (e) {
      setErr(e instanceof Error && e.message ? e.message : "The check stopped. Try again.");
    }
    setNow(null);
  };
  const A = ({ p }: { p: string }) => (
    <a className="break-all text-primary underline" href={p} target="_blank">
      {p}
    </a>
  );
  return (
    <Card title="Check the links">
      <p className="text-sm">
        Reads every page in the sitemap, then lists broken links and pages that few others link to. The menu and footer
        are not counted.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button type="button" className="btn btn-primary" disabled={now !== null} onClick={run}>
          {r ? "Check again" : "Check now"}
        </button>
        <span role="status" className="text-sm">
          {now}
        </span>
      </div>
      {err && (
        <div className="mt-4">
          <Bad m={err} />
        </div>
      )}
      {r && (
        <div className="mt-6 space-y-6 text-sm">
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {(
              [
                ["Pages read", r.pages],
                ["Links on them", r.links],
                ["Broken links", r.bad.length],
                ["Pages with under 3 links", r.weak.length],
              ] as const
            ).map(([l, n]) => (
              <div key={l} className="flex flex-col-reverse">
                <dt>{l}</dt>
                <dd className="text-2xl font-bold text-navy">{n.toLocaleString("en-US")}</dd>
              </div>
            ))}
          </dl>
          <p>{r.auto.toLocaleString("en-US")} of these links were made inside texts by the system.</p>
          {r.bad.length > 0 && (
            <section>
              <h3 className="font-bold">Links that do not open</h3>
              <ul className="mt-2 divide-y divide-border">
                {r.bad.map((b) => (
                  <li key={b.p} className="py-2">
                    <A p={b.p} /> on <A p={b.from} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          {r.weak.length > 0 && (
            <section>
              <h3 className="font-bold">Pages that need more links</h3>
              <p className="mt-1">Mention them in a guide, or add a word for them below.</p>
              <ul className="mt-2 max-h-80 divide-y divide-border overflow-y-auto">
                {r.weak.map((w) => (
                  <li key={w.path} className="flex justify-between gap-4 py-2">
                    <span>
                      <strong className="block text-navy">{w.title}</strong>
                      <A p={w.path} />
                    </span>
                    <span className="shrink-0">{w.n === 1 ? "1 link" : `${w.n} links`}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {r.vague.length > 0 && (
            <section>
              <h3 className="font-bold">Links with unclear words</h3>
              <ul className="mt-2 divide-y divide-border">
                {r.vague.slice(0, 50).map((v) => (
                  <li key={v.path} className="py-2">
                    “{v.words}” on <A p={v.path} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </Card>
  );
}
export function LinkSettings({ s }: { s: LinkRules }) {
  const [on, setOn] = useState(s.on),
    [max, setMax] = useState(String(s.max)),
    [rules, setRules] = useState(s.rules),
    [off, setOff] = useState(s.off.join("\n"));
  const set = (i: number, k: "phrase" | "path", v: string) =>
    setRules(rules.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  return (
    <Card title="Links inside texts">
      <label className="flex min-h-11 items-center gap-3 font-semibold text-navy">
        <input type="checkbox" className="size-5" checked={on} onChange={(e) => setOn(e.target.checked)} />
        Link names of our pages in guides, descriptions and answers
      </label>
      <label className="mt-3 block max-w-60 text-sm font-semibold text-navy">
        Most links in the text of one page
        <input
          className="field mt-1"
          type="number"
          min={1}
          max={20}
          value={max}
          onChange={(e) => setMax(e.target.value)}
        />
      </label>
      <h3 className="mt-6 text-sm font-bold">Your own words</h3>
      <p className="text-sm text-muted-foreground">These come before the automatic ones.</p>
      <ul className="mt-2 space-y-2">
        {rules.map((r, i) => (
          <li key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input
              className="field"
              aria-label={`Word or phrase ${i + 1}`}
              placeholder="Word or phrase"
              value={r.phrase}
              onChange={(e) => set(i, "phrase", e.target.value)}
            />
            <input
              className="field"
              aria-label={`Page ${i + 1}`}
              placeholder="/things-to-do/parks/"
              value={r.path}
              onChange={(e) => set(i, "path", e.target.value)}
            />
            <button type="button" className="btn btn-outline" onClick={() => setRules(rules.filter((_, j) => j !== i))}>
              Remove
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="btn btn-outline mt-2"
        onClick={() => setRules([...rules, { phrase: "", path: "" }])}
      >
        Add a word
      </button>
      <label className="mt-6 block max-w-xl text-sm font-semibold text-navy">
        Words that must never become a link, one per line
        <textarea className="field mt-1" rows={4} value={off} onChange={(e) => setOff(e.target.value)} />
      </label>
      <div className="mt-4">
        <Act
          primary
          run={() =>
            saveSetting("links", {
              on,
              max: Number(max),
              rules: rules
                .map((r) => ({ phrase: r.phrase.trim(), path: r.path.trim() }))
                .filter((r) => r.phrase || r.path),
              off: off
                .split("\n")
                .map((x) => x.trim())
                .filter(Boolean),
            })
          }
        >
          Save
        </Act>
      </div>
    </Card>
  );
}
