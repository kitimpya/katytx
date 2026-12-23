"use client";
import { ImageUp } from "lucide-react";
import { useRouter } from "next/navigation";
import Papa from "papaparse";
import { useState } from "react";
import { coverRows, type CoverGroup } from "@/lib/cover-rows";
import { Card } from "./kit";
type State = "loading" | "ok" | "broken" | "small" | "saved" | "failed";
export function CoverImporter() {
  const router = useRouter(),
    [groups, setGroups] = useState<CoverGroup[]>([]),
    [out, setOut] = useState({ google: 0, social: 0, none: 0 }),
    [st, setSt] = useState<Record<string, State>>({}),
    [why, setWhy] = useState<Record<string, string>>({}),
    [off, setOff] = useState<Set<string>>(new Set()),
    [replace, setReplace] = useState(false),
    [err, setErr] = useState(""),
    [busy, setBusy] = useState(false),
    [sum, setSum] = useState<{ saved: number; kept: number; missing: number; failed: number } | null>(null),
    mark = (k: string, s: State) => setSt((o) => (o[k] && o[k] !== "loading" ? o : { ...o, [k]: s })),
    ready = groups.filter((g) => !off.has(g.image) && ["ok", "failed"].includes(st[g.image] ?? "")),
    count = ready.reduce((n, g) => n + g.items.length, 0),
    waiting = groups.filter((g) => !st[g.image]).length;
  const load = (f?: File) => {
    if (!f) return;
    setErr("");
    setSum(null);
    setGroups([]);
    if (!/\.csv$/i.test(f.name)) return setErr("Choose a .csv file.");
    Papa.parse<Record<string, string>>(f, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h) => h.replace(/^\uFEFF/, "").trim(),
      complete: (r) => {
        const h = r.meta.fields ?? [];
        if (!h.includes("Page") || !h.includes("Image URL"))
          return setErr("The file needs a Page column and an Image URL column. Start from Download Businesses.");
        const x = coverRows(r.data);
        setSt({});
        setWhy({});
        setOff(new Set());
        setOut(x.out);
        setGroups(x.groups);
      },
      error: () => setErr("That file could not be read."),
    });
  };
  const save = async () => {
    setBusy(true);
    setErr("");
    const t = { saved: 0, kept: 0, missing: 0, failed: 0 },
      list = [...ready];
    const work = async () => {
      for (let g = list.shift(); g; g = list.shift()) {
        const k = g.image;
        try {
          const r = await fetch("/api/admin/covers/", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ image: k, host: g.host, slugs: g.items.map((x) => x.slug), replace }),
            }),
            d = await r.json();
          if (!r.ok) throw new Error(d.error);
          t.saved += d.saved;
          t.kept += d.kept;
          t.missing += d.missing;
          setSt((o) => ({ ...o, [k]: "saved" }));
        } catch (e) {
          t.failed += g.items.length;
          setSt((o) => ({ ...o, [k]: "failed" }));
          setWhy((o) => ({ ...o, [k]: (e as Error).message }));
        }
        setSum({ ...t });
      }
    };
    await Promise.all([work(), work(), work()]);
    setBusy(false);
    router.refresh();
  };
  return (
    <div className="max-w-6xl space-y-5">
      <Card title="1. Choose your file">
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border p-8 text-center focus-within:border-primary hover:border-primary">
          <ImageUp className="size-7 text-primary" />
          <span className="font-semibold">Choose a CSV file</span>
          <span className="text-sm text-muted-foreground">Nothing is saved until you check the pictures.</span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              load(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        {err && (
          <p role="alert" className="mt-3 text-sm font-medium text-red-700">
            {err}
          </p>
        )}
        {(out.google > 0 || out.social > 0 || out.none > 0) && (
          <ul className="mt-4 list-disc space-y-1 pl-5 text-sm">
            {out.google > 0 && (
              <li>
                {out.google.toLocaleString("en-US")} Google pictures left out. Google does not allow websites to store
                them.
              </li>
            )}
            {out.social > 0 && <li>{out.social} Facebook or Instagram pictures left out. Those links expire.</li>}
            {out.none > 0 && <li>{out.none.toLocaleString("en-US")} rows left out without a picture link.</li>}
          </ul>
        )}
      </Card>
      {groups.length > 0 && (
        <Card title="2. Check the pictures">
          <p className="text-sm text-muted-foreground">
            Untick any picture that is wrong for the business. Pictures that are broken or too small are left out. Each
            cover shows a credit to the website it came from.
          </p>
          <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {groups.map((g) => {
              const s = st[g.image] ?? "loading",
                can = s === "ok" || s === "failed",
                names = [...new Set(g.items.map((x) => x.name))].join(", ");
              return (
                <li key={g.image} className="overflow-hidden rounded-lg border border-border">
                  <label className={can ? "block cursor-pointer" : "block"}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={g.image}
                      alt=""
                      referrerPolicy="no-referrer"
                      onLoad={(e) => mark(g.image, e.currentTarget.naturalWidth < 380 ? "small" : "ok")}
                      onError={() => mark(g.image, "broken")}
                      className={`aspect-[2/1] w-full bg-muted object-cover ${can && !off.has(g.image) ? "" : s === "saved" ? "" : "opacity-40"}`}
                    />
                    <span className="flex items-start gap-2 p-2.5 text-sm">
                      <input
                        type="checkbox"
                        className="mt-0.5 size-4 shrink-0 accent-primary"
                        disabled={!can || busy}
                        checked={s === "saved" || (can && !off.has(g.image))}
                        onChange={(e) => {
                          const n = new Set(off);
                          if (e.target.checked) n.delete(g.image);
                          else n.add(g.image);
                          setOff(n);
                        }}
                      />
                      <span className="min-w-0">
                        <span className="block font-semibold break-words">
                          {names}
                          {g.items.length > 1 && ` (${g.items.length} places)`}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">{g.host}</span>
                        {s !== "ok" && s !== "loading" && (
                          <span
                            className={`block text-xs font-medium ${s === "saved" ? "text-green-700" : "text-red-700"}`}
                          >
                            {s === "saved"
                              ? "Done"
                              : s === "small"
                                ? "Too small"
                                : s === "broken"
                                  ? "Picture does not open"
                                  : why[g.image]}
                          </span>
                        )}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <button className="btn btn-primary" disabled={!count || busy} onClick={save}>
              {busy ? "Saving photos…" : `Save ${count} cover ${count === 1 ? "photo" : "photos"}`}
            </button>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={replace}
                disabled={busy}
                onChange={(e) => setReplace(e.target.checked)}
              />
              Replace covers that are already there
            </label>
            {waiting > 0 && <span className="text-sm text-muted-foreground">Checking {waiting} pictures…</span>}
          </div>
          {sum && (
            <p role="status" className="mt-3 text-sm font-medium">
              {sum.saved} saved
              {sum.kept > 0 && `, ${sum.kept} already had a cover`}
              {sum.missing > 0 && `, ${sum.missing} not found on the site`}
              {sum.failed > 0 && `, ${sum.failed} failed`}.
            </p>
          )}
        </Card>
      )}
    </div>
  );
}
