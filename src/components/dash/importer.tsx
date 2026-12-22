"use client";
import { FileUp } from "lucide-react";
import { useRouter } from "next/navigation";
import Papa from "papaparse";
import { useMemo, useState } from "react";
import { ENTITIES, autoMap, cleanRow } from "@/lib/admin/import";
import { Card } from "./kit";
type Row = Record<string, string>;
export function Importer({ cats }: { cats: string[] }) {
  const router = useRouter(),
    [entity, setEntity] = useState("businesses"),
    [file, setFile] = useState(""),
    [heads, setHeads] = useState<string[]>([]),
    [rows, setRows] = useState<Row[]>([]),
    [map, setMap] = useState<Record<string, string>>({}),
    [existing, setEx] = useState("skip"),
    [publish, setPub] = useState(false),
    [cat, setCat] = useState(""),
    [prog, setProg] = useState<{
      done: number;
      inserted: number;
      updated: number;
      skipped: number;
      failed: number;
    } | null>(null),
    [state, setState] = useState<"idle" | "running" | "done">("idle"),
    [err, setErr] = useState(""),
    [over, setOver] = useState(false),
    [id, setId] = useState(""),
    e = ENTITIES[entity];
  const load = (f?: File) => {
    if (!f) return;
    setErr("");
    setState("idle");
    setProg(null);
    if (!/\.csv$/i.test(f.name) && f.type !== "text/csv")
      return setErr("Choose a .csv file. In Excel or Google Sheets, save or download as CSV first.");
    if (f.size > 40e6) return setErr("Split files over 40 MB.");
    Papa.parse<Row>(f, {
      header: true,
      skipEmptyLines: "greedy",
      complete: (r) => {
        const h = (r.meta.fields ?? []).filter(Boolean);
        if (!r.data.length || h.length < 2) return setErr("We could not find a heading row and data in that file.");
        if (r.data.length > 50000) return setErr("Import up to 50,000 rows at a time.");
        setHeads(h);
        setRows(r.data);
        setMap(autoMap(h, e.cols));
        setFile(f.name);
      },
      error: () => setErr("That file could not be read."),
    });
  };
  const conv = useMemo(
    () => (r: Row) =>
      Object.fromEntries(
        Object.entries(map)
          .filter(([, c]) => c)
          .map(([h, c]) => [c, String(r[h] ?? "").slice(0, 8000)]),
      ) as Row,
    [map],
  );
  const check = useMemo(() => {
      let bad = 0;
      const first: { n: number; m: string }[] = [];
      rows.forEach((r, i) => {
        try {
          const x = conv(r);
          cleanRow(entity, cat && !x.category ? { ...x, category: cat } : x, publish);
        } catch (z) {
          bad++;
          if (first.length < 8) first.push({ n: i + 2, m: (z as Error).message });
        }
      });
      return { bad, first };
    }, [rows, conv, entity, publish, cat]),
    miss = e.required.filter((c) => !Object.values(map).includes(c) && !(c === "category" && cat));
  const send = async (b: object) => {
    for (let t = 0; ; t++) {
      try {
        const r = await fetch("/api/admin/import/", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(b),
          }),
          d = await r.json();
        if (r.ok) return d;
        if (r.status < 500) throw Object.assign(new Error(d.error), { stop: true });
        throw new Error(d.error);
      } catch (x) {
        if (t > 0 || (x as { stop?: boolean }).stop || (b as { step: string }).step === "rows") throw x;
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
  };
  const run = async () => {
    setState("running");
    setErr("");
    const sum = { done: 0, inserted: 0, updated: 0, skipped: 0, failed: 0 };
    setProg({ ...sum });
    try {
      const { id } = await send({
        step: "start",
        entity,
        filename: file,
        total: rows.length,
        options: { existing, publish, category: cat || undefined },
      });
      setId(id);
      const S = 50;
      for (let i = 0; i < rows.length; i += S) {
        const d = await send({
          step: "rows",
          id,
          rows: rows.slice(i, i + S).map((r, j) => ({ n: i + j + 2, r: conv(r) })),
        });
        sum.done = Math.min(rows.length, i + S);
        for (const k of ["inserted", "updated", "skipped", "failed"] as const) sum[k] += d[k];
        setProg({ ...sum });
      }
      await send({ step: "finish", id });
      setState("done");
    } catch (x) {
      setErr(
        `${(x as Error).message || "The connection dropped."} ${sum.done} of ${rows.length} rows were processed. Run the same file again with “Skip” to continue.`,
      );
      setState("done");
    }
    router.refresh();
  };
  return (
    <div className="space-y-5">
      <Card title="1. Choose what to import">
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm font-semibold">
            Type
            <select
              className="field mt-1 !w-56"
              value={entity}
              disabled={state === "running"}
              onChange={(x) => {
                setEntity(x.target.value);
                setMap(autoMap(heads, ENTITIES[x.target.value].cols));
              }}
            >
              {Object.entries(ENTITIES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
          <a className="btn btn-outline" href={`/api/admin/export/?entity=${entity}&template=1`}>
            Download template
          </a>
          <a className="btn btn-outline" href={`/api/admin/export/?entity=${entity}`}>
            Export all {e.label.toLowerCase()}
          </a>
        </div>
        <label
          onDragOver={(x) => {
            x.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(x) => {
            x.preventDefault();
            setOver(false);
            load(x.dataTransfer.files[0]);
          }}
          className={`mt-4 flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed p-8 text-center ${over ? "border-primary bg-secondary" : "border-input"}`}
        >
          <FileUp className="size-8 text-primary" aria-hidden />
          <span className="font-semibold text-navy">
            {file ? `${file}: ${rows.length.toLocaleString("en-US")} rows` : "Drop a CSV file here, or choose one"}
          </span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(x) => {
              load(x.target.files?.[0]);
              x.target.value = "";
            }}
          />
        </label>
      </Card>
      {err && (
        <p role="alert" className="rounded-lg bg-[#FDECEA] px-4 py-3 text-sm text-[#8C1D18]">
          {err}
        </p>
      )}
      {rows.length > 0 && (
        <>
          <Card title="2. Match the columns">
            <p className="mb-3 text-sm">We matched the headings we recognized. Change any that are wrong.</p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {heads.map((h) => (
                <label key={h} className="flex items-center gap-2 text-sm">
                  <span className="w-1/2 truncate font-medium" title={h}>
                    {h}
                  </span>
                  <select
                    className="field !h-9"
                    value={map[h] ?? ""}
                    onChange={(x) => setMap({ ...map, [h]: x.target.value })}
                  >
                    <option value="">Do not import</option>
                    {e.cols.map((c) => (
                      <option key={c} value={c} disabled={Object.entries(map).some(([a, b]) => b === c && a !== h)}>
                        {c}
                        {e.required.includes(c) ? " *" : ""}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            {miss.length > 0 && <p className="mt-3 font-semibold text-[#B3261E]">Still needed: {miss.join(", ")}</p>}
          </Card>
          <Card title="3. Check and choose options">
            <div className="mb-4 overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted text-left">
                    {Object.values(map)
                      .filter(Boolean)
                      .map((c) => (
                        <th key={c} className="px-3 py-2">
                          {c}
                        </th>
                      ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 5).map((r, i) => {
                    const c = conv(r);
                    return (
                      <tr key={i} className="border-t border-border">
                        {Object.values(map)
                          .filter(Boolean)
                          .map((k) => (
                            <td key={k} className="max-w-48 truncate px-3 py-2">
                              {c[k]}
                            </td>
                          ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="font-semibold text-navy">
              {(rows.length - check.bad).toLocaleString("en-US")} rows look ready.
              {check.bad > 0 && ` ${check.bad.toLocaleString("en-US")} have a problem and will be left out.`}
            </p>
            {check.first.length > 0 && (
              <ul className="mt-2 list-disc pl-5 text-sm">
                {check.first.map((f) => (
                  <li key={f.n}>
                    Row {f.n}: {f.m}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold">
                If a record already exists
                <select className="field mt-1" value={existing} onChange={(x) => setEx(x.target.value)}>
                  <option value="skip">Skip it</option>
                  <option value="update">Update it with the filled-in columns</option>
                </select>
              </label>
              {e.cols.includes("subcategory") && (
                <label className="text-sm font-semibold">
                  Category for rows without one
                  <select className="field mt-1" value={cat} onChange={(x) => setCat(x.target.value)}>
                    <option value="">None</option>
                    {cats.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <label className="mt-4 flex items-start gap-2.5 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-5 accent-[#CF1820]"
                checked={publish}
                onChange={(x) => setPub(x.target.checked)}
              />
              <span>
                <strong className="text-navy">Publish straight away.</strong> Leave this off to import as drafts and
                check them first.
              </span>
            </label>
            <button
              type="button"
              className="btn btn-primary mt-5"
              disabled={state === "running" || miss.length > 0 || check.bad === rows.length}
              onClick={run}
            >
              {state === "running" ? "Importing…" : `Import ${rows.length.toLocaleString("en-US")} rows`}
            </button>
            {prog && (
              <div className="mt-5" aria-live="polite">
                <progress
                  className="h-3 w-full accent-[#CF1820]"
                  max={rows.length}
                  value={prog.done}
                  aria-label="Import progress"
                />
                <p className="mt-2 text-sm">
                  {prog.done.toLocaleString("en-US")} of {rows.length.toLocaleString("en-US")}. Added {prog.inserted},
                  updated {prog.updated}, skipped {prog.skipped}, failed {prog.failed}.
                </p>
                {state === "done" && prog.failed > 0 && (
                  <a className="btn btn-outline mt-3" href={`/api/admin/export/?errors=${id}`}>
                    Download failed rows
                  </a>
                )}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
