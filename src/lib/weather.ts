import "server-only";
import { TZ } from "./env";
type P = {
  name: string;
  startTime: string;
  isDaytime: boolean;
  temperature: number;
  windSpeed: string;
  windDirection: string;
  shortForecast: string;
  detailedForecast: string;
  probabilityOfPrecipitation?: { value: number | null };
};
export type Day = {
  date: string;
  hi: number | null;
  lo: number | null;
  text: string;
  detail?: string;
  rain: string;
  /** Days 8 to 10 come from a second service. */
  far?: boolean;
};
const get = async (u: string) => {
  const r = await fetch(u, {
    headers: { "User-Agent": "explorekatytx.com (info@explorekatytx.com)", Accept: "application/json" },
    next: { revalidate: 900 },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
};
const day = (t: string) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(t)),
  hour = (t: string) =>
    Number(new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", hourCycle: "h23" }).format(new Date(t))),
  f = (c: number) => Math.round(c * 1.8 + 32);
const SKY: [RegExp, string][] = [
  [/thunder/, "Thunderstorms"],
  [/snow|sleet/, "Wintry mix"],
  [/heavyrain/, "Heavy rain"],
  [/lightrain/, "Light rain"],
  [/rain/, "Rain"],
  [/fog/, "Fog"],
  [/^cloudy/, "Cloudy"],
  [/partly/, "Partly cloudy"],
  [/fair/, "Mostly clear"],
  [/clear/, "Clear"],
];
type Far = {
  time: string;
  data: {
    instant: { details: { air_temperature: number } };
    next_6_hours?: {
      summary: { symbol_code: string };
      details: { air_temperature_max?: number; air_temperature_min?: number; precipitation_amount?: number };
    };
  };
};
/** The Norwegian Meteorological Institute (CC BY 4.0) covers the days that the National Weather Service does not. */
async function later(lat: number, lng: number, after: string, n: number): Promise<Day[]> {
  try {
    const d = await get(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${lat}&lon=${lng}`),
      by = new Map<string, Far[]>();
    for (const x of d.properties.timeseries as Far[]) {
      const k = day(x.time);
      if (k > after) by.set(k, [...(by.get(k) ?? []), x]);
    }
    return [...by]
      .filter(([, l]) => l.length >= 4 && l.some((x) => hour(x.time) >= 11 && hour(x.time) <= 15))
      .slice(0, n)
      .map(([date, l]) => {
        const six = l.map((x) => x.data.next_6_hours).filter((x) => x != null),
          now = l.map((x) => x.data.instant.details.air_temperature),
          noon = l.find((x) => hour(x.time) >= 11 && x.data.next_6_hours)?.data.next_6_hours?.summary.symbol_code ?? "",
          mm = six.reduce((s, x) => s + (x.details.precipitation_amount ?? 0), 0);
        return {
          date,
          hi: f(Math.max(...now, ...six.map((x) => x.details.air_temperature_max ?? -99))),
          lo: f(Math.min(...now, ...six.map((x) => x.details.air_temperature_min ?? 99))),
          text: SKY.find(([r]) => r.test(noon))?.[1] ?? "Mixed",
          rain: mm >= 1 ? `${(mm / 25.4).toFixed(1)} in` : "",
          far: true,
        };
      });
  } catch {
    return [];
  }
}
export async function getWeather(lat: number, lng: number) {
  try {
    const p = (await get(`https://api.weather.gov/points/${lat},${lng}`)).properties;
    const [fc, h, a] = await Promise.all([
      get(p.forecast),
      get(p.forecastHourly),
      get(`https://api.weather.gov/alerts/active?point=${lat},${lng}`),
    ]);
    const per = fc.properties.periods as P[],
      days: Day[] = [];
    for (const x of per) {
      // A night belongs to the day it starts on. "Overnight" after midnight belongs to the day before, which has gone.
      const k = day(x.startTime);
      if (!x.isDaytime && hour(x.startTime) < 6) continue;
      let d = days.find((y) => y.date === k);
      if (!d)
        days.push((d = { date: k, hi: null, lo: null, text: x.shortForecast, detail: x.detailedForecast, rain: "" }));
      if (x.isDaytime) d.hi = x.temperature;
      else d.lo = x.temperature;
      const c = x.probabilityOfPrecipitation?.value ?? 0;
      if (c > (parseInt(d.rain) || 0)) d.rain = `${c}%`;
    }
    const far = await later(lat, lng, days.at(-1)!.date, 10 - days.length);
    return {
      now: per[0],
      days: [...days, ...far],
      hours: (h.properties.periods as P[]).filter((x) => new Date(x.startTime).getTime() + 36e5 > Date.now()),
      updated: fc.properties.updateTime as string,
      alerts: a.features.map(
        (x: { properties: { headline: string; event: string; instruction: string | null } }) => x.properties,
      ) as { headline: string; event: string; instruction: string | null }[],
    };
  } catch {
    return null;
  }
}
const ES: [RegExp, string][] = [
  [/slight chance (of )?/gi, "baja probabilidad de "],
  [/chance (of )?/gi, "probabilidad de "],
  [/\blikely\b/gi, "probable"],
  [/isolated /gi, "aisladas "],
  [/scattered /gi, "dispersas "],
  [/showers and thunderstorms/gi, "chubascos y tormentas"],
  [/rain showers/gi, "chubascos"],
  [/light rain/gi, "lluvia ligera"],
  [/heavy rain/gi, "lluvia fuerte"],
  [/thunderstorms|t-storms/gi, "tormentas"],
  [/showers/gi, "chubascos"],
  [/drizzle/gi, "llovizna"],
  [/wintry mix/gi, "aguanieve"],
  [/\brain\b/gi, "lluvia"],
  [/\bsnow\b/gi, "nieve"],
  [/patchy fog/gi, "niebla en partes"],
  [/areas of fog/gi, "zonas con niebla"],
  [/dense fog/gi, "niebla densa"],
  [/\bfog\b/gi, "niebla"],
  [/mostly sunny/gi, "mayormente soleado"],
  [/partly sunny/gi, "parcialmente soleado"],
  [/sunny/gi, "soleado"],
  [/mostly cloudy/gi, "mayormente nublado"],
  [/partly cloudy/gi, "parcialmente nublado"],
  [/cloudy/gi, "nublado"],
  [/mostly clear/gi, "mayormente despejado"],
  [/clear/gi, "despejado"],
  [/breezy/gi, "con brisa"],
  [/windy/gi, "ventoso"],
  [/\bhot\b/gi, "caluroso"],
  [/\bcold\b/gi, "frío"],
  [/mixed/gi, "variable"],
  [/\bthen\b/gi, "luego"],
  [/\band\b/gi, "y"],
];
export const skyEs = (s: string) => {
  const t = ES.reduce((x, [r, w]) => x.replace(r, w), s).toLowerCase();
  return t[0].toUpperCase() + t.slice(1);
};
export const toC = (x: number) => Math.round((x - 32) / 1.8);
