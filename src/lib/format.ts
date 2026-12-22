import { TZ } from "./env";
export const fmtDate = (
  d: string | Date | null | undefined,
  o: Intl.DateTimeFormatOptions = { month: "long", day: "numeric", year: "numeric" },
) => {
  if (!d) return "";
  const only = typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d);
  return new Intl.DateTimeFormat("en-US", { ...o, timeZone: only ? "UTC" : TZ }).format(
    new Date(only ? d + "T00:00:00Z" : d),
  );
};
export const fmtTime = (d: string | Date) =>
  new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: TZ }).format(new Date(d));
export const clock = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${h < 12 ? "a.m." : "p.m."}`;
};
export const num = (n: number | null | undefined) => (n == null ? "" : new Intl.NumberFormat("en-US").format(n));
export const usd = (n: number | null | undefined, d = 0) =>
  n == null
    ? ""
    : new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: d,
        minimumFractionDigits: d,
      }).format(n);
export const duration = (min: number) => {
  const h = Math.floor(min / 60),
    m = Math.round(min % 60);
  return h ? `${h} hr${h > 1 ? "s" : ""}${m ? ` ${m} min` : ""}` : `${m} min`;
};
export const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const katyToday = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
export const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const telHref = (p: string) => "tel:+1" + p.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
export const directions = (
  l: { latitude?: number | null; longitude?: number | null; address?: string | null; city?: string | null },
  name = "",
) =>
  "https://www.google.com/maps/dir/?api=1&destination=" +
  encodeURIComponent(l.address ? `${name}, ${l.address}, ${l.city ?? "Katy"}, TX` : `${l.latitude},${l.longitude}`);
export const safeUrl = (u: string | null | undefined) => {
  if (!u) return null;
  try {
    const x = new URL(u);
    return ["http:", "https:"].includes(x.protocol) ? x.href : null;
  } catch {
    return null;
  }
};
export const host = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
};
/** Local wall-clock time in Katy ("2027-03-20T12:00") to an ISO instant. */
export const katyToIso = (local: string) => {
  const guess = new Date(local + "Z");
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: TZ,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
      .formatToParts(guess)
      .map((x) => [x.type, x.value]),
  );
  const shown = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  return new Date(guess.getTime() + (guess.getTime() - shown)).toISOString();
};
export const isoToKaty = (iso: string) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: TZ,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
};
