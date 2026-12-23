"use client";
import dynamic from "next/dynamic";
import { Plus, Trash2 } from "lucide-react";
import Link from "@/components/dash/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { saveRecord } from "@/app/actions/admin";
import { RESOURCES, type Field } from "@/lib/admin/resources";
import { isoToKaty } from "@/lib/format";
import { ImageInput } from "./image-input";
const RichText = dynamic(() => import("./rich-text").then((m) => m.RichText), {
  ssr: false,
  loading: () => <div className="field min-h-56" />,
});
type V = Record<string, unknown>;
type Opt = { value: string; label: string };
export function Pairs({
  value,
  onChange,
  keys,
  labels,
  multiline,
}: {
  value: Record<string, string>[];
  onChange: (v: Record<string, string>[]) => void;
  keys: [string, string];
  labels: [string, string];
  multiline?: boolean;
}) {
  const set = (i: number, k: string, x: string) => onChange(value.map((r, j) => (j === i ? { ...r, [k]: x } : r)));
  return (
    <div className="space-y-2">
      {value.map((r, i) => (
        <div key={i} className="flex gap-2 rounded-lg bg-muted p-2">
          <div className="grid flex-1 gap-2">
            <input
              className="field"
              aria-label={labels[0]}
              placeholder={labels[0]}
              value={r[keys[0]] ?? ""}
              onChange={(e) => set(i, keys[0], e.target.value)}
            />
            {multiline ? (
              <textarea
                className="field"
                rows={2}
                aria-label={labels[1]}
                placeholder={labels[1]}
                value={r[keys[1]] ?? ""}
                onChange={(e) => set(i, keys[1], e.target.value)}
              />
            ) : (
              <input
                className="field"
                aria-label={labels[1]}
                placeholder={labels[1]}
                value={r[keys[1]] ?? ""}
                onChange={(e) => set(i, keys[1], e.target.value)}
              />
            )}
          </div>
          <button
            type="button"
            aria-label="Remove"
            className="grid size-11 place-items-center rounded-lg text-[#B3261E] hover:bg-white"
            onClick={() => onChange(value.filter((_, j) => j !== i))}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      ))}
      <button type="button" className="btn btn-outline !min-h-9" onClick={() => onChange([...value, {}])}>
        <Plus className="size-4" />
        Add
      </button>
    </div>
  );
}
export function DatesInput({
  value,
  onChange,
}: {
  value: { starts: string; ends: string }[];
  onChange: (v: { starts: string; ends: string }[]) => void;
}) {
  const set = (i: number, k: string, x: string) => onChange(value.map((r, j) => (j === i ? { ...r, [k]: x } : r)));
  return (
    <div className="space-y-2">
      {value.map((d, i) => (
        <div key={i} className="flex flex-wrap items-end gap-2">
          <label className="text-sm">
            Starts
            <input
              type="datetime-local"
              className="field mt-1"
              value={d.starts}
              onChange={(e) => set(i, "starts", e.target.value)}
            />
          </label>
          <label className="text-sm">
            Ends
            <input
              type="datetime-local"
              className="field mt-1"
              value={d.ends}
              onChange={(e) => set(i, "ends", e.target.value)}
            />
          </label>
          <button
            type="button"
            className="grid size-11 place-items-center text-[#B3261E]"
            aria-label="Remove date"
            onClick={() => onChange(value.filter((_, j) => j !== i))}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="btn btn-outline !min-h-9"
        onClick={() => onChange([...value, { starts: "", ends: "" }])}
      >
        <Plus className="size-4" />
        Add a date
      </button>
      <p className="text-sm text-muted-foreground">Times are Katy time (Central).</p>
    </div>
  );
}
export function RecordForm({
  resource,
  id,
  initial,
  relations,
}: {
  resource: string;
  id: string;
  initial: V;
  relations: Record<string, Opt[]>;
}) {
  const r = RESOURCES[resource],
    router = useRouter(),
    [v, setV] = useState<V>(() =>
      Object.fromEntries(
        r.fields.map((f) => {
          let x = initial[f.name];
          if (f.type === "datetime" && x) x = isoToKaty(String(x));
          if (f.type === "json" && f.name !== "dates") x = JSON.stringify(x ?? {}, null, 2);
          if (f.type === "tags") x = ((x as string[]) ?? []).join(", ");
          if (f.type === "multi") x = ((x as unknown[]) ?? []).map(String);
          if (f.type === "faqs" || f.type === "sources" || f.name === "dates") x = x ?? [];
          return [f.name, x ?? (f.type === "bool" ? false : "")];
        }),
      ),
    ),
    [err, setErr] = useState<Record<string, string>>({}),
    [msg, setMsg] = useState(""),
    [busy, go] = useTransition(),
    [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const f = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", f);
    return () => window.removeEventListener("beforeunload", f);
  }, [dirty]);
  const set = (k: string, x: unknown) => {
    setV((o) => ({ ...o, [k]: x }));
    setDirty(true);
  };
  const save = (over: V = {}) =>
    go(async () => {
      const x = await saveRecord(resource, id, { ...v, ...over }).catch(
        () =>
          ({ ok: false, message: "The connection dropped. Your changes are still here. Try again." }) as Awaited<
            ReturnType<typeof saveRecord>
          >,
      );
      setErr(x.errors ?? {});
      setMsg(x.ok ? "" : (x.message ?? "Not saved."));
      if (!x.ok) {
        toast.error(x.message ?? "Not saved.");
        const k = Object.keys(x.errors ?? {})[0];
        if (k) document.getElementById("i-" + k)?.scrollIntoView({ block: "center" });
        return;
      }
      setV((o) => ({ ...o, ...over }));
      setDirty(false);
      toast.success("Saved");
      if (id === "new") router.replace(`/admin/${resource}/${x.id}/`);
      else router.refresh();
    });
  const groups = [...new Set(r.fields.map((f) => f.group ?? ""))],
    len = (f: Field) =>
      (f.name === "seo_title" || f.name === "meta_description") && v[f.name]
        ? ` ${String(v[f.name]).length} characters.`
        : "";
  const input = (f: Field) => {
    const a = { id: "i-" + f.name, "aria-invalid": !!err[f.name], className: "field mt-1" },
      s = String(v[f.name] ?? "");
    switch (f.type) {
      case "textarea":
        return (
          <textarea
            {...a}
            rows={f.name === "description" ? 7 : 3}
            value={s}
            onChange={(e) => set(f.name, e.target.value)}
          />
        );
      case "html":
        return (
          <div className="mt-1" id={a.id}>
            <RichText label={f.label} value={s} onChange={(h) => set(f.name, h)} />
          </div>
        );
      case "select":
        return (
          <select {...a} value={s} onChange={(e) => set(f.name, e.target.value)}>
            {!f.required && <option value="">None</option>}
            {f.options!.map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        );
      case "relation":
        return (
          <Relation
            id={a.id}
            opts={relations[f.name] ?? []}
            value={s}
            onChange={(x) => set(f.name, x)}
            required={f.required}
          />
        );
      case "multi": {
        const m = v[f.name] as string[];
        return (
          <div id={a.id} className="mt-1 flex flex-wrap gap-2">
            {f.options!.map(([k, l]) => (
              <button
                key={k}
                type="button"
                className="chip"
                aria-pressed={m.includes(k)}
                onClick={() => set(f.name, m.includes(k) ? m.filter((y) => y !== k) : [...m, k])}
              >
                {l}
              </button>
            ))}
          </div>
        );
      }
      case "image":
        return (
          <div className="mt-1" id={a.id}>
            <ImageInput allowUrl label={f.label} value={s || null} onChange={(u) => set(f.name, u ?? "")} />
          </div>
        );
      case "faqs":
        return (
          <div className="mt-1">
            <Pairs
              multiline
              value={v[f.name] as Record<string, string>[]}
              onChange={(x) => set(f.name, x)}
              keys={["q", "a"]}
              labels={f.name === "facts" ? ["Label", "Value"] : ["Question", "Answer"]}
            />
          </div>
        );
      case "sources":
        return (
          <div className="mt-1" id={a.id}>
            <Pairs
              value={v[f.name] as Record<string, string>[]}
              onChange={(x) => set(f.name, x)}
              keys={["title", "url"]}
              labels={["Source name", "https://"]}
            />
          </div>
        );
      case "json":
        return f.name === "dates" ? (
          <div className="mt-1" id={a.id}>
            <DatesInput value={v.dates as { starts: string; ends: string }[]} onChange={(x) => set("dates", x)} />
          </div>
        ) : (
          <textarea
            {...a}
            rows={6}
            className="field mt-1 font-mono !text-sm"
            value={s}
            onChange={(e) => set(f.name, e.target.value)}
          />
        );
      default:
        return (
          <input
            {...a}
            type={f.type === "date" ? "date" : f.type === "datetime" ? "datetime-local" : "text"}
            inputMode={f.type === "number" ? "decimal" : undefined}
            placeholder={f.type === "tags" ? "Separate with commas" : undefined}
            value={s}
            onChange={(e) => set(f.name, e.target.value)}
          />
        );
    }
  };
  const pub = r.statuses?.includes("published"),
    url = id !== "new" && initial.status === "published" ? r.preview?.(initial) : null;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="space-y-5"
    >
      {msg && (
        <p role="alert" className="rounded-lg bg-[#FDECEA] px-4 py-3 text-sm text-[#8C1D18]">
          {msg}
        </p>
      )}
      {groups.map((g) => (
        <section key={g} className="panel p-5 sm:p-6">
          {g && <h2 className="mb-4 text-lg font-bold">{g}</h2>}
          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            {r.fields
              .filter((f) => (f.group ?? "") === g)
              .map((f) =>
                f.type === "bool" ? (
                  <label
                    key={f.name}
                    className="flex min-h-11 items-center gap-2.5 self-end text-sm font-semibold text-navy"
                  >
                    <input
                      type="checkbox"
                      className="size-5 accent-[#CF1820]"
                      checked={!!v[f.name]}
                      onChange={(e) => set(f.name, e.target.checked)}
                    />
                    {f.label}
                  </label>
                ) : (
                  <div key={f.name} className={`min-w-0 ${f.half ? "" : "sm:col-span-2"}`}>
                    <label htmlFor={"i-" + f.name} className="text-sm font-semibold text-navy">
                      {f.label}
                      {f.required && <span className="text-[#B3261E]"> *</span>}
                    </label>
                    {input(f)}
                    {err[f.name] ? (
                      <p className="mt-1 text-sm font-medium text-[#B3261E]">{err[f.name]}</p>
                    ) : (
                      (f.hint || len(f)) && (
                        <p className="mt-1 text-sm text-muted-foreground">
                          {f.hint}
                          {len(f)}
                        </p>
                      )
                    )}
                  </div>
                ),
              )}
          </div>
        </section>
      ))}
      <div className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center gap-2 border-t border-border bg-white/95 px-4 py-3 sm:-mx-7 sm:px-7">
        <button className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : "Save"}
        </button>
        {pub && v.status !== "published" && (
          <button type="button" className="btn btn-teal" disabled={busy} onClick={() => save({ status: "published" })}>
            Save and publish
          </button>
        )}
        {pub && v.status === "published" && id !== "new" && (
          <button type="button" className="btn btn-outline" disabled={busy} onClick={() => save({ status: "draft" })}>
            Unpublish
          </button>
        )}
        {r.preview && id !== "new" && (
          <Link className="btn btn-outline" target="_blank" href={url ?? `/admin/${resource}/${id}/preview/`}>
            {url ? "View on site" : "Preview draft"}
          </Link>
        )}
        {dirty && <span className="text-sm text-muted-foreground">Unsaved changes</span>}
      </div>
    </form>
  );
}
function Relation({
  id,
  opts,
  value,
  onChange,
  required,
}: {
  id: string;
  opts: Opt[];
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  const cur = opts.find((o) => o.value === value),
    [q, setQ] = useState(cur?.label ?? "");
  if (opts.length <= 150)
    return (
      <select id={id} className="field mt-1" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{required ? "Choose one" : "None"}</option>
        {opts.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  return (
    <>
      <input
        id={id}
        className="field mt-1"
        list={id + "l"}
        value={q}
        placeholder="Start typing a name"
        onChange={(e) => {
          setQ(e.target.value);
          onChange(opts.find((o) => o.label === e.target.value)?.value ?? "");
        }}
      />
      <datalist id={id + "l"}>
        {opts.map((o) => (
          <option key={o.value} value={o.label} />
        ))}
      </datalist>
    </>
  );
}
