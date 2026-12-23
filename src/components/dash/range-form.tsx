"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { RANGES } from "@/lib/ranges";
export function RangeForm({
  from,
  to,
  compare = true,
  children,
}: {
  from: string;
  to: string;
  compare?: boolean;
  children?: React.ReactNode;
}) {
  const sp = useSearchParams(),
    r = useRouter(),
    p = usePathname(),
    k = sp.get("range") ?? "30d",
    go = (x: Record<string, string>) => {
      const s = new URLSearchParams(sp);
      for (const [a, b] of Object.entries(x))
        if (b) s.set(a, b);
        else s.delete(a);
      r.push(`${p}?${s}`);
    };
  return (
    <div className="mb-6 flex flex-wrap items-end gap-3">
      <label className="block text-sm font-semibold [&>.field]:block">
        Period
        <select
          className="field mt-1 !w-44"
          value={k}
          onChange={(e) =>
            go(
              e.target.value === "custom" ? { range: "custom", from, to } : { range: e.target.value, from: "", to: "" },
            )
          }
        >
          {RANGES.map(([a, b]) => (
            <option key={a} value={a}>
              {b}
            </option>
          ))}
        </select>
      </label>
      {k === "custom" && (
        <>
          <label className="block text-sm font-semibold [&>.field]:block">
            From
            <input
              type="date"
              className="field mt-1"
              defaultValue={from}
              max={to}
              onChange={(e) => e.target.value && go({ from: e.target.value })}
            />
          </label>
          <label className="block text-sm font-semibold [&>.field]:block">
            To
            <input
              type="date"
              className="field mt-1"
              defaultValue={to}
              min={from}
              onChange={(e) => e.target.value && go({ to: e.target.value })}
            />
          </label>
        </>
      )}
      {children}
      {compare && (
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-5 accent-[#CF1820]"
            checked={sp.get("compare") !== "0"}
            onChange={(e) => go({ compare: e.target.checked ? "" : "0" })}
          />
          Compare with the period before
        </label>
      )}
    </div>
  );
}
export function ParamSelect({ name, label, options }: { name: string; label: string; options: [string, string][] }) {
  const sp = useSearchParams(),
    r = useRouter(),
    p = usePathname();
  return (
    <label className="block text-sm font-semibold [&>.field]:block">
      {label}
      <select
        className="field mt-1 !w-52"
        value={sp.get(name) ?? ""}
        onChange={(e) => {
          const s = new URLSearchParams(sp);
          if (e.target.value) s.set(name, e.target.value);
          else s.delete(name);
          r.push(`${p}?${s}`);
        }}
      >
        {options.map(([a, b]) => (
          <option key={a} value={a}>
            {b}
          </option>
        ))}
      </select>
    </label>
  );
}
