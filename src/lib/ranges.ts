import { addDays, katyToday } from "./format";
export const RANGES: [string, string][] = [
  ["today", "Today"],
  ["yesterday", "Yesterday"],
  ["7d", "Last 7 days"],
  ["30d", "Last 30 days"],
  ["90d", "Last 90 days"],
  ["month", "This month"],
  ["last-month", "Last month"],
  ["year", "This year"],
  ["custom", "Custom dates"],
];
const ok = (d?: string) => !!d && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d));
export function span(k = "30d", from?: string, to?: string, t = katyToday()): { from: string; to: string } {
  const m = t.slice(0, 8) + "01";
  switch (k) {
    case "today":
      return { from: t, to: t };
    case "yesterday": {
      const y = addDays(t, -1);
      return { from: y, to: y };
    }
    case "7d":
      return { from: addDays(t, -6), to: t };
    case "90d":
      return { from: addDays(t, -89), to: t };
    case "month":
      return { from: m, to: t };
    case "last-month": {
      const e = addDays(m, -1);
      return { from: e.slice(0, 8) + "01", to: e };
    }
    case "year":
      return { from: t.slice(0, 5) + "01-01", to: t };
    case "custom":
      if (ok(from) && ok(to) && from! <= to!) return { from: from!, to: to! };
  }
  return { from: addDays(t, -29), to: t };
}
export function previous(s: { from: string; to: string }) {
  const n = Math.round((Date.parse(s.to) - Date.parse(s.from)) / 864e5) + 1;
  return { from: addDays(s.from, -n), to: addDays(s.from, -1) };
}
export const change = (a: number, b: number) => (b ? ((a - b) / b) * 100 : null);
