"use client";
import { useMemo, useState } from "react";
import { addDays, fmtDate, katyToday } from "@/lib/format";
import { METHODS, NAMES, prayerClock, prayerTimes, type Method } from "@/lib/prayer";
import { track } from "@/lib/track";
import { useNow } from "./use-now";
const L: Record<string, string> = {
  fajr: "Fajr",
  sunrise: "Sunrise",
  dhuhr: "Dhuhr",
  asr: "Asr",
  maghrib: "Maghrib",
  isha: "Isha",
};
export function PrayerTool({ serverDay }: { serverDay: string }) {
  const now = useNow(),
    day = now ? katyToday(new Date(now)) : serverDay,
    [m, setM] = useState<Method>("NorthAmerica"),
    [hanafi, setH] = useState(false),
    [off, setOff] = useState(0);
  const t = useMemo(() => prayerTimes(day, m, hanafi), [day, m, hanafi]);
  const next = useMemo(() => {
    if (!now) return null;
    const n = NAMES.filter((x) => x !== "sunrise").find((x) => t[x].getTime() > now);
    return n ? { n, at: t[n] } : { n: "fajr" as const, at: prayerTimes(addDays(day, 1), m, hanafi).fajr };
  }, [now, t, day, m, hanafi]);
  const left = next && now ? Math.max(0, Math.floor((next.at.getTime() - now) / 1000)) : 0;
  const month = useMemo(() => {
    const [y, mo] = day.split("-").map(Number),
      f = new Date(Date.UTC(y, mo - 1 + off, 1)),
      n = new Date(Date.UTC(f.getUTCFullYear(), f.getUTCMonth() + 1, 0)).getUTCDate(),
      p = f.toISOString().slice(0, 8);
    return {
      label: fmtDate(p + "01", { month: "long", year: "numeric" }),
      days: Array.from({ length: n }, (_, i) => p + String(i + 1).padStart(2, "0")),
    };
  }, [day, off]);
  return (
    <div>
      <div className="overflow-hidden rounded-xl bg-navy text-white">
        <div className="flex flex-wrap items-end justify-between gap-4 p-6">
          <div>
            <p className="text-[#C9C4BB]">
              {fmtDate(day, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
            </p>
            {next && (
              <p className="mt-1 text-2xl font-extrabold">
                {L[next.n]} at {prayerClock(next.at)}
              </p>
            )}
          </div>
          {next && (
            <p className="text-right" role="timer">
              <span className="block text-sm text-[#C9C4BB]">Time until {L[next.n]}</span>
              <span className="text-3xl font-extrabold tabular-nums">
                {Math.floor(left / 3600)}:{String(Math.floor((left % 3600) / 60)).padStart(2, "0")}:
                {String(left % 60).padStart(2, "0")}
              </span>
            </p>
          )}
        </div>
        <dl className="grid grid-cols-2 border-t border-[#3A3A40] sm:grid-cols-3 lg:grid-cols-6">
          {NAMES.map((n) => (
            <div key={n} className={`p-4 text-center ${next?.n === n ? "bg-teal-dark" : ""}`}>
              <dt className="text-sm text-[#E6E2DB]">{L[n]}</dt>
              <dd className="mt-1 text-xl font-bold tabular-nums">{prayerClock(t[n])}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">
          Calculation method
          <select
            className="field mt-1"
            value={m}
            onChange={(e) => {
              setM(e.target.value as Method);
              track("prayer_settings", { label: e.target.value });
            }}
          >
            {Object.entries(METHODS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Asr time
          <select
            className="field mt-1"
            value={hanafi ? "h" : "s"}
            onChange={(e) => {
              setH(e.target.value === "h");
              track("prayer_settings", { label: "asr" });
            }}
          >
            <option value="s">Standard (Shafi, Maliki, Hanbali)</option>
            <option value="h">Hanafi (later)</option>
          </select>
        </label>
      </div>
      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Prayer times for {month.label}</h2>
        <div className="flex gap-2">
          <button type="button" className="chip" onClick={() => setOff(off - 1)}>
            Previous month
          </button>
          <button type="button" className="chip" onClick={() => setOff(off + 1)}>
            Next month
          </button>
        </div>
      </div>
      <div className="panel mt-4 overflow-x-auto">
        <table className="w-full min-w-[620px] text-sm tabular-nums">
          <thead>
            <tr className="bg-muted text-left text-navy">
              <th className="px-4 py-2.5">Date</th>
              {NAMES.map((n) => (
                <th key={n} className="px-3 py-2.5">
                  {L[n]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {month.days.map((d) => {
              const x = prayerTimes(d, m, hanafi);
              return (
                <tr key={d} className={`border-t border-border ${d === day ? "bg-accent font-semibold" : ""}`}>
                  <th scope="row" className="px-4 py-2 text-left font-medium">
                    {fmtDate(d, { weekday: "short", month: "short", day: "numeric" })}
                  </th>
                  {NAMES.map((n) => (
                    <td key={n} className="px-3 py-2">
                      {prayerClock(x[n])}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
