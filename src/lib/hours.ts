import { DAYS, clock } from "./format";
import type { Hour } from "./types";
const m = (t: string) => {
  const [h, x] = t.split(":").map(Number);
  return h * 60 + x;
};
export const label = (h: Hour[]) =>
  !h.length
    ? "Not listed"
    : h[0].is_closed
      ? "Closed"
      : h.map((x) => (x.opens === x.closes ? "Open 24 hours" : `${clock(x.opens!)} to ${clock(x.closes!)}`)).join(", ");
export const week = (h: Hour[]) =>
  [1, 2, 3, 4, 5, 6, 0].map((d) => ({
    d,
    day: DAYS[d],
    h: h.filter((x) => x.day === d).sort((a, b) => (a.opens ?? "").localeCompare(b.opens ?? "")),
  }));
export const slots = (h: Hour[], today: string, yesterday: string) => {
  const sp = new Set(
    h.filter((x) => x.date === today || x.date === yesterday).map((x) => new Date(x.date + "T12:00:00Z").getUTCDay()),
  );
  return h
    .filter((x) => !x.is_closed && (x.day != null ? !sp.has(x.day) : x.date === today || x.date === yesterday))
    .map((x) => ({ d: x.day ?? new Date(x.date + "T12:00:00Z").getUTCDay(), o: m(x.opens!), c: m(x.closes!) }));
};
export const schemaHours = (h: Hour[]) =>
  h
    .filter((x) => x.day != null && !x.is_closed)
    .map((x) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: `https://schema.org/${DAYS[x.day!]}`,
      opens: x.opens!.slice(0, 5),
      closes: x.opens === x.closes ? "23:59" : x.closes!.slice(0, 5),
    }));
