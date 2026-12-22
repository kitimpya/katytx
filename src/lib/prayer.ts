import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PrayerTimes } from "adhan";
import { KATY, TZ } from "./env";
export const METHODS = {
  NorthAmerica: "ISNA (North America)",
  MuslimWorldLeague: "Muslim World League",
  Egyptian: "Egyptian General Authority",
  UmmAlQura: "Umm al-Qura, Makkah",
  Karachi: "University of Islamic Sciences, Karachi",
  MoonsightingCommittee: "Moonsighting Committee",
} as const;
export type Method = keyof typeof METHODS;
export const NAMES = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"] as const;
export function prayerTimes(iso: string, method: Method = "NorthAmerica", hanafi = false) {
  const [y, m, d] = iso.split("-").map(Number),
    p = CalculationMethod[method]();
  p.madhab = hanafi ? Madhab.Hanafi : Madhab.Shafi;
  p.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
  const t = new PrayerTimes(new Coordinates(KATY.lat, KATY.lng), new Date(y, m - 1, d), p);
  return Object.fromEntries(NAMES.map((n) => [n, t[n]])) as Record<(typeof NAMES)[number], Date>;
}
export const prayerClock = (d: Date) =>
  new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: TZ }).format(d);
