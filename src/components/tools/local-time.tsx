"use client";
import { TZ } from "@/lib/env";
import { dst } from "@/lib/dst";
import { fmtDate } from "@/lib/format";
import { useNow } from "./use-now";
export function LocalTime() {
  const n = useNow(),
    d = n ? new Date(n) : null,
    i = d ? dst(d) : null;
  const other = d ? Intl.DateTimeFormat().resolvedOptions().timeZone : TZ;
  return (
    <div
      className="rounded-xl bg-navy p-8 text-center text-white"
      role="timer"
      aria-label="Current time in Katy, Texas"
    >
      <p className="min-h-[1.1em] text-5xl font-extrabold tabular-nums sm:text-7xl">
        {d
          ? new Intl.DateTimeFormat("en-US", {
              timeZone: TZ,
              hour: "numeric",
              minute: "2-digit",
              second: "2-digit",
            }).format(d)
          : ""}
      </p>
      <p className="mt-3 text-lg">
        {d ? new Intl.DateTimeFormat("en-US", { timeZone: TZ, dateStyle: "full" }).format(d) : ""}
      </p>
      <dl className="mx-auto mt-6 grid max-w-2xl gap-4 border-t border-[#1F4468] pt-5 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-[#BCCCDC]">Time zone</dt>
          <dd className="font-semibold">{i?.on ? "Central Daylight Time (CDT)" : "Central Standard Time (CST)"}</dd>
        </div>
        <div>
          <dt className="text-[#BCCCDC]">UTC offset</dt>
          <dd className="font-semibold">{i?.on ? "UTC−5" : "UTC−6"}</dd>
        </div>
        <div>
          <dt className="text-[#BCCCDC]">Next clock change</dt>
          <dd className="font-semibold">{i ? `${fmtDate(i.next)} (${i.on ? "back" : "forward"} 1 hour)` : ""}</dd>
        </div>
      </dl>
      {d && other !== TZ && (
        <p className="mt-5 text-sm text-[#D9E2EC]">
          Where you are:{" "}
          {new Intl.DateTimeFormat("en-US", {
            hour: "numeric",
            minute: "2-digit",
            weekday: "short",
            timeZoneName: "short",
          }).format(d)}
        </p>
      )}
    </div>
  );
}
