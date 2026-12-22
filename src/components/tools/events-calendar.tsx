"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { EventCard } from "@/components/site/cards";
import { Empty } from "@/components/site/bits";
import { addDays, fmtDate, fmtTime, katyToday } from "@/lib/format";
import type { EventRow } from "@/lib/types";
import { track } from "@/lib/track";
const R = ["All upcoming", "Today", "Tomorrow", "This weekend", "This month", "Free events"] as const;
export const CATS: Record<string, string> = {
  festivals: "Festivals",
  christmas: "Christmas",
  halloween: "Halloween",
  "july-4th": "July 4th",
  easter: "Easter",
  music: "Music",
  sports: "Sports",
  family: "Family",
  markets: "Markets",
  community: "Community",
  business: "Business",
  arts: "Arts",
};
export function range(r: string, today: string): [string, string] | null {
  const dow = new Date(today + "T12:00:00Z").getUTCDay();
  if (r === "Today") return [today, today];
  if (r === "Tomorrow") return [addDays(today, 1), addDays(today, 1)];
  if (r === "This weekend") {
    const f = dow === 0 ? 0 : dow === 6 ? 0 : 5 - dow;
    return [addDays(today, Math.max(f, 0)), addDays(today, dow === 0 ? 0 : 7 - dow)];
  }
  if (r === "This month") {
    const [y, m] = today.split("-").map(Number);
    return [today, new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10)];
  }
  return null;
}
export function EventsBrowser({
  events,
  today: t0,
  compact,
  fixed,
}: {
  events: EventRow[];
  today: string;
  compact?: boolean;
  fixed?: string;
}) {
  const [r, setR] = useState<string>(R[0]),
    [cat, setCat] = useState(fixed ?? ""),
    [view, setView] = useState("list"),
    [from, setFrom] = useState(""),
    [mo, setMo] = useState(0),
    today = t0;
  const occ = useMemo(
    () =>
      events
        .flatMap((e) =>
          e.event_occurrences
            .filter((o) => !o.cancelled)
            .map((o) => ({
              e,
              o,
              d: katyToday(new Date(o.starts_at)),
              end: katyToday(new Date(o.ends_at ?? o.starts_at)),
            })),
        )
        .filter((x) => x.end >= today)
        .sort((a, b) => a.o.starts_at.localeCompare(b.o.starts_at)),
    [events, today],
  );
  const w = range(r, today),
    list = occ.filter(
      (x) =>
        (!cat || x.e.category === cat) &&
        (r !== "Free events" || x.e.is_free) &&
        (!w || (x.d <= w[1] && x.end >= w[0])) &&
        (!from || x.end >= from),
    ),
    cats = [...new Set(occ.map((x) => x.e.category))];
  const [y, m] = today.split("-").map(Number),
    first = new Date(Date.UTC(y, m - 1 + mo, 1)),
    p = first.toISOString().slice(0, 8),
    days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const pick = (x: string) => {
    setR(x);
    track("calendar_interaction", { label: x });
  };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {R.map((x) => (
          <button key={x} type="button" className="chip" aria-pressed={r === x} onClick={() => pick(x)}>
            {x}
          </button>
        ))}
        {!compact && (
          <div className="ml-auto flex rounded-lg border border-input bg-white p-0.5" role="group" aria-label="View">
            {["list", "calendar"].map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => {
                  setView(v);
                  track("calendar_interaction", { label: v });
                }}
                className="h-9 rounded-md px-3 text-sm font-semibold capitalize aria-pressed:bg-navy aria-pressed:text-white"
              >
                {v}
              </button>
            ))}
          </div>
        )}
      </div>
      {!compact && (
        <div className="mt-3 flex flex-wrap gap-3">
          {!fixed && cats.length > 1 && (
            <select
              aria-label="Category"
              className="field !w-auto"
              value={cat}
              onChange={(e) => setCat(e.target.value)}
            >
              <option value="">All categories</option>
              {cats.map((c) => (
                <option key={c} value={c}>
                  {CATS[c]}
                </option>
              ))}
            </select>
          )}
          <label className="flex items-center gap-2 text-sm">
            Starting from
            <input
              type="date"
              className="field !w-auto"
              min={today}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
        </div>
      )}
      {view === "calendar" && !compact ? (
        <div className="mt-5">
          <div className="mb-3 flex items-center gap-3">
            <button
              type="button"
              className="chip"
              aria-label="Previous month"
              disabled={mo === 0}
              onClick={() => setMo(mo - 1)}
            >
              <ChevronLeft className="size-4" />
            </button>
            <h2 className="text-lg font-bold">{fmtDate(p + "01", { month: "long", year: "numeric" })}</h2>
            <button type="button" className="chip" aria-label="Next month" onClick={() => setMo(mo + 1)}>
              <ChevronRight className="size-4" />
            </button>
          </div>
          <div
            className="grid grid-cols-7 overflow-hidden rounded-xl border border-border bg-border text-sm"
            style={{ gap: 1 }}
          >
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="bg-muted py-2 text-center font-semibold">
                {d}
              </div>
            ))}
            {Array.from({ length: first.getUTCDay() }, (_, i) => (
              <div key={"b" + i} className="bg-[#F3F6FA]" />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const d = p + String(i + 1).padStart(2, "0"),
                ev = occ.filter((x) => x.d <= d && x.end >= d && (!cat || x.e.category === cat));
              return (
                <div key={d} className="min-h-16 bg-white p-1.5 sm:min-h-24">
                  <span
                    className={
                      d === today
                        ? "inline-grid size-6 place-items-center rounded-full bg-primary font-bold text-white"
                        : ""
                    }
                  >
                    {i + 1}
                  </span>
                  {ev.map((x) => (
                    <Link
                      key={x.o.id}
                      href={`/events/${x.e.slug}/`}
                      className="mt-1 block truncate rounded bg-accent px-1 py-0.5 text-xs font-semibold text-teal-dark"
                      title={`${x.e.title}, ${fmtTime(x.o.starts_at)}`}
                    >
                      {x.e.title}
                    </Link>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="mt-5">
          {list.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {(compact ? list.slice(0, 6) : list).map((x) => (
                <EventCard key={x.o.id} e={x.e} at={x.o.starts_at} />
              ))}
            </div>
          ) : (
            <Empty title={r === R[0] ? "No events listed yet" : `Nothing listed for ${r.toLowerCase()}`}>
              We only show events we can confirm.{" "}
              {r !== R[0] && occ.length > 0 && (
                <button type="button" className="font-medium text-primary underline" onClick={() => pick(R[0])}>
                  See all upcoming events
                </button>
              )}{" "}
              Running one? <Link href="/submit-event/">Submit it free</Link>.
            </Empty>
          )}
        </div>
      )}
    </div>
  );
}
