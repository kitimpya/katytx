"use client";
import Link from "@/components/dash/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { bulkAction } from "@/app/actions/admin";
import { RESOURCES } from "@/lib/admin/resources";
import { fmtDate } from "@/lib/format";
import { Pill } from "./kit";
const get = (r: Record<string, unknown>, p: string): unknown =>
  p
    .split(".")
    .reduce<unknown>(
      (a, k) =>
        Array.isArray(a) ? (a[0] as Record<string, unknown>)?.[k] : (a as Record<string, unknown> | null)?.[k],
      r,
    );
export function ResourceTable({
  resource,
  rows,
  total,
  page,
  size,
}: {
  resource: string;
  rows: Record<string, unknown>[];
  total: number;
  page: number;
  size: number;
}) {
  const r = RESOURCES[resource],
    [sel, setSel] = useState<string[]>([]),
    [act, setAct] = useState(""),
    [busy, go] = useTransition(),
    router = useRouter(),
    path = usePathname(),
    sp = useSearchParams();
  const nav = (x: Record<string, string>) => {
    const s = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(x))
      if (v) s.set(k, v);
      else s.delete(k);
    if (!("page" in x)) s.delete("page");
    setSel([]);
    router.push(`${path}?${s}`);
  };
  const run = () => {
    if (!act || !sel.length) return;
    if (
      act === "delete" &&
      !window.confirm(`Delete ${sel.length} for good? This cannot be undone. Archiving keeps them.`)
    )
      return;
    go(async () => {
      const x = await bulkAction(resource, sel, act).catch(() => ({ ok: false, message: "The connection dropped." }));
      if (x.ok) {
        toast.success(x.message);
        setSel([]);
        router.refresh();
      } else toast.error(x.message);
    });
  };
  const cell = (row: Record<string, unknown>, k: string) => {
    const v = get(row, k);
    if (k === "status" && v) return <Pill s={String(v)} />;
    if (typeof v === "boolean") return v ? "Yes" : "";
    if (/_at$|_on$/.test(k) && v) return fmtDate(String(v), { month: "short", day: "numeric", year: "numeric" });
    return Array.isArray(v) ? v.join(", ") : v == null ? "" : String(v);
  };
  const pages = Math.max(1, Math.ceil(total / size));
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            nav({ q: String(new FormData(e.currentTarget).get("q")) });
          }}
        >
          <input
            name="q"
            aria-label={`Search ${r.title}`}
            defaultValue={sp.get("q") ?? ""}
            placeholder={`Search ${r.title.toLowerCase()}`}
            className="field !w-60"
          />
          <button className="btn btn-outline">Search</button>
        </form>
        {r.statuses && (
          <select
            aria-label="Status"
            className="field !w-auto"
            value={sp.get("status") ?? ""}
            onChange={(e) => nav({ status: e.target.value })}
          >
            <option value="">All statuses</option>
            {r.statuses.map((s) => (
              <option key={s} value={s}>
                {s[0].toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        )}
        {sel.length > 0 && (
          <div className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-1.5">
            <span className="text-sm font-semibold">{sel.length} selected</span>
            <select
              aria-label="Action"
              className="field !h-9 !w-auto"
              value={act}
              onChange={(e) => setAct(e.target.value)}
            >
              <option value="">Choose an action</option>
              {r.statuses?.map((s) => (
                <option key={s} value={`status:${s}`}>
                  Set to {s}
                </option>
              ))}
              {r.flags?.flatMap((f) => [
                <option key={f} value={`on:${f}`}>
                  Mark {f}
                </option>,
                <option key={"n" + f} value={`off:${f}`}>
                  Remove {f}
                </option>,
              ])}
              <option value="delete">Delete</option>
            </select>
            <button className="btn btn-primary !min-h-9" disabled={busy || !act} onClick={run}>
              {busy ? "Working…" : "Apply"}
            </button>
          </div>
        )}
      </div>
      <div className="panel overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted text-left text-navy">
              <th className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  aria-label="Select all"
                  className="size-4"
                  checked={rows.length > 0 && sel.length === rows.length}
                  onChange={(e) => setSel(e.target.checked ? rows.map((x) => String(x.id)) : [])}
                />
              </th>
              {r.cols.map(([, l]) => (
                <th key={l} className="px-3 py-3 font-semibold">
                  {l}
                </th>
              ))}
            </tr>
          </thead>
          <tbody data-preload-idle="2">
            {rows.map((x) => (
              <tr key={String(x.id)} className="border-t border-border hover:bg-muted/50">
                <td className="px-4">
                  <input
                    type="checkbox"
                    className="size-4"
                    aria-label={`Select ${x[r.label]}`}
                    checked={sel.includes(String(x.id))}
                    onChange={(e) => setSel(e.target.checked ? [...sel, String(x.id)] : sel.filter((y) => y !== x.id))}
                  />
                </td>
                {r.cols.map(([k], i) => (
                  <td key={k} className={`max-w-72 truncate px-3 py-3 ${i ? "text-muted-foreground" : ""}`}>
                    {i === 0 ? (
                      <Link
                        className="font-semibold text-navy hover:text-primary hover:underline"
                        href={`/admin/${resource}/${x.id}/`}
                      >
                        {cell(x, k)}
                      </Link>
                    ) : (
                      cell(x, k)
                    )}
                  </td>
                ))}
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-muted-foreground">
                  Nothing found. Change the search or status, or add a {r.one}.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex items-center justify-between text-sm">
        <span>{total.toLocaleString("en-US")} total</span>
        <span className="flex items-center gap-2">
          <button className="chip" disabled={page < 2} onClick={() => nav({ page: String(page - 1) })}>
            Previous
          </button>
          Page {page} of {pages}
          <button className="chip" disabled={page >= pages} onClick={() => nav({ page: String(page + 1) })}>
            Next
          </button>
        </span>
      </div>
    </div>
  );
}
