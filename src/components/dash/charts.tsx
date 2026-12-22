"use client";
import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmtDate } from "@/lib/format";
type D = Record<string, string | number>;
const C = ["#CF1820", "#17171A", "#D97706"];
export function Trend({
  data,
  series,
  height = 260,
  group = true,
}: {
  data: D[];
  series: [string, string][];
  height?: number;
  group?: boolean;
}) {
  const [g, setG] = useState("day"),
    rows = useMemo(() => {
      if (g === "day") return data;
      const m = new Map<string, D>();
      for (const r of data) {
        const d = new Date(r.d + "T12:00:00Z");
        if (g === "week") d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
        const k = g === "month" ? String(r.d).slice(0, 7) + "-01" : d.toISOString().slice(0, 10),
          o = m.get(k) ?? { d: k };
        for (const [s] of series) o[s] = Number(o[s] ?? 0) + Number(r[s]);
        m.set(k, o);
      }
      return [...m.values()];
    }, [data, g, series]);
  const total = data.reduce((a, r) => a + series.reduce((b, [s]) => b + Number(r[s]), 0), 0);
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <ul className="flex flex-wrap gap-4 text-sm">
          {series.map(([s, l], i) => (
            <li key={s} className="flex items-center gap-1.5">
              <span className="h-1 w-4 rounded" style={{ background: C[i] }} />
              {l}
            </li>
          ))}
        </ul>
        {group && data.length > 10 && (
          <div className="flex gap-1">
            {["day", "week", "month"].map((x) => (
              <button
                key={x}
                type="button"
                className="chip !min-h-8 !px-2.5 !text-xs"
                aria-pressed={g === x}
                onClick={() => setG(x)}
              >
                By {x}
              </button>
            ))}
          </div>
        )}
      </div>
      {total ? (
        <ResponsiveContainer width="100%" height={height}>
          <LineChart data={rows} margin={{ left: -18, right: 8, top: 6 }}>
            <CartesianGrid vertical={false} stroke="#EAE5DB" />
            <XAxis
              dataKey="d"
              tickLine={false}
              axisLine={false}
              fontSize={12}
              minTickGap={28}
              tickFormatter={(d) =>
                fmtDate(d, g === "month" ? { month: "short", year: "2-digit" } : { month: "short", day: "numeric" })
              }
            />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
            <Tooltip
              labelFormatter={(d) => fmtDate(String(d))}
              contentStyle={{ borderRadius: 10, borderColor: "#E6E1D8", fontSize: 13 }}
            />
            {series.map(([s, l], i) => (
              <Line
                key={s}
                type="monotone"
                dataKey={s}
                name={l}
                stroke={C[i]}
                strokeWidth={2.2}
                dot={rows.length < 3}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      ) : (
        <p className="grid place-items-center text-sm text-muted-foreground" style={{ height }}>
          No activity recorded in this period.
        </p>
      )}
    </div>
  );
}
export function Bars({
  rows,
  base,
  rating,
}: {
  rows: { label: string; n: number; slug?: string; rating_count?: number }[];
  base?: string;
  rating?: boolean;
}) {
  const max = Math.max(1, ...rows.map((r) => Number(r.n)));
  return rows.length ? (
    <ul className="space-y-1.5 text-sm">
      {rows.map((r, i) => {
        const h = r.slug ? `/business/${r.slug}/` : base === "path" ? r.label : null;
        return (
          <li key={r.label + i} className="relative flex justify-between gap-3 overflow-hidden rounded-md px-2 py-1.5">
            <span
              aria-hidden
              className="absolute inset-y-0 left-0 rounded-md bg-secondary"
              style={{ width: `${(100 * Number(r.n)) / max}%` }}
            />
            <span className="relative min-w-0 truncate" title={r.label}>
              {h ? (
                <a className="hover:underline" href={h}>
                  {r.label}
                </a>
              ) : (
                r.label
              )}
            </span>
            <span className="relative font-semibold tabular-nums">
              {rating ? `${Number(r.n).toFixed(1)} (${r.rating_count})` : Number(r.n).toLocaleString("en-US")}
            </span>
          </li>
        );
      })}
    </ul>
  ) : (
    <p className="py-5 text-sm text-muted-foreground">Nothing recorded in this period.</p>
  );
}
const G =
  "AK,0,0 ME,11,0 VT,10,1 NH,11,1 WA,1,2 ID,2,2 MT,3,2 ND,4,2 MN,5,2 IL,6,2 WI,6,1 MI,7,2 NY,9,2 RI,10,3 MA,10,2 OR,1,3 NV,2,3 WY,3,3 SD,4,3 IA,5,3 IN,6,3 OH,7,3 PA,8,3 NJ,9,3 CT,11,3 CA,1,4 UT,2,4 CO,3,4 NE,4,4 MO,5,4 KY,6,4 WV,7,4 VA,8,4 MD,9,4 DE,10,4 AZ,2,5 NM,3,5 KS,4,5 AR,5,5 TN,6,5 NC,7,5 SC,8,5 DC,9,5 OK,4,6 LA,5,6 MS,6,6 AL,7,6 GA,8,6 HI,0,7 TX,4,7 FL,9,7"
    .split(" ")
    .map((x) => x.split(","));
export function StateMap({ rows }: { rows: { label: string; n: number }[] }) {
  const m = new Map(rows.map((r) => [r.label, Number(r.n)])),
    max = Math.max(1, ...m.values());
  return (
    <svg
      viewBox="0 0 480 324"
      className="w-full"
      role="img"
      aria-label={`Sessions by U.S. state. ${rows
        .slice(0, 5)
        .map((r) => `${r.label} ${r.n}`)
        .join(", ")}`}
    >
      {G.map(([s, x, y]) => {
        const n = m.get(s) ?? 0,
          a = n ? 0.2 + 0.8 * Math.sqrt(n / max) : 0;
        return (
          <g key={s} transform={`translate(${+x * 40},${+y * 40 + 2})`}>
            <rect width="37" height="37" rx="5" fill={n ? "#CF1820" : "#F5F1E9"} fillOpacity={n ? a : 1}>
              <title>{`${s}: ${n} sessions`}</title>
            </rect>
            <text
              x="18.5"
              y="23"
              textAnchor="middle"
              fontSize="12"
              fontWeight="600"
              fill={a > 0.5 ? "#fff" : "#1D1D20"}
            >
              {s}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
export function Download({
  name,
  sections,
}: {
  name: string;
  sections: [string, { label: string; n: number | string }[]][];
}) {
  return (
    <button
      type="button"
      className="btn btn-outline"
      onClick={() => {
        const q = (v: unknown) => {
            let s = String(v ?? "");
            if (/^[=+\-@]/.test(s) && Number.isNaN(Number(s))) s = "'" + s;
            return `"${s.replace(/"/g, '""')}"`;
          },
          csv =
            "\ufeffSection,Item,Value\r\n" +
            sections.flatMap(([t, r]) => r.map((x) => [t, x.label, x.n].map(q).join(","))).join("\r\n"),
          a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
        a.download = `${name}.csv`;
        a.click();
        URL.revokeObjectURL(a.href);
      }}
    >
      Download CSV
    </button>
  );
}
