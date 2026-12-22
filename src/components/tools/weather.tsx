import "server-only";
import { Droplets, TriangleAlert, Wind } from "lucide-react";
import { KATY } from "@/lib/env";
import { fmtTime } from "@/lib/format";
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
const get = async (u: string) => {
  const r = await fetch(u, {
    headers: { "User-Agent": "explorekatytx.com (info@explorekatytx.com)", Accept: "application/geo+json" },
    next: { revalidate: 900 },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
};
export async function getWeather() {
  try {
    const p = (await get(`https://api.weather.gov/points/${KATY.lat},${KATY.lng}`)).properties;
    const [f, h, a] = await Promise.all([
      get(p.forecast),
      get(p.forecastHourly),
      get(`https://api.weather.gov/alerts/active?point=${KATY.lat},${KATY.lng}`),
    ]);
    return {
      days: f.properties.periods as P[],
      hours: (h.properties.periods as P[]).slice(0, 24),
      updated: f.properties.updateTime as string,
      alerts: a.features.map(
        (x: { properties: { headline: string; event: string; instruction: string | null } }) => x.properties,
      ) as { headline: string; event: string; instruction: string | null }[],
    };
  } catch {
    return null;
  }
}
export async function Weather() {
  const w = await getWeather();
  if (!w)
    return (
      <div className="panel p-6">
        <p className="font-semibold text-navy">The National Weather Service feed is not responding right now.</p>
        <p className="mt-1">
          See the forecast at{" "}
          <a
            className="text-primary underline"
            href="https://forecast.weather.gov/MapClick.php?lat=29.7858&lon=-95.8245"
          >
            weather.gov
          </a>
          .
        </p>
      </div>
    );
  const n = w.hours[0];
  return (
    <div>
      {w.alerts.map((a, i) => (
        <div
          key={i}
          role="alert"
          className="mb-4 flex gap-3 rounded-xl border-2 border-[#B3261E] bg-[#FDECEA] p-4 text-[#5F1410]"
        >
          <TriangleAlert className="size-6 shrink-0" aria-hidden />
          <div>
            <p className="font-bold">{a.event}</p>
            <p className="text-sm">{a.headline}</p>
            {a.instruction && (
              <details className="mt-2 text-sm">
                <summary className="font-semibold">What to do</summary>
                <p className="mt-1 whitespace-pre-line">{a.instruction}</p>
              </details>
            )}
          </div>
        </div>
      ))}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="rounded-xl bg-navy p-6 text-white">
          <p className="text-sm text-[#BCCCDC]">This hour in Katy</p>
          <p className="mt-1 text-6xl font-extrabold">{n.temperature}°F</p>
          <p className="text-lg">{n.shortForecast}</p>
          <p className="mt-4 flex gap-5 text-sm">
            <span className="flex items-center gap-1.5">
              <Wind className="size-4" aria-hidden />
              {n.windSpeed} {n.windDirection}
            </span>
            <span className="flex items-center gap-1.5">
              <Droplets className="size-4" aria-hidden />
              {n.probabilityOfPrecipitation?.value ?? 0}% rain
            </span>
          </p>
          <p className="mt-5 text-sm leading-6 text-[#D9E2EC]">{w.days[0].detailedForecast}</p>
        </div>
        <div className="panel min-w-0 p-5">
          <h2 className="text-lg font-bold">Next 24 hours</h2>
          <ul className="mt-3 flex gap-2 overflow-x-auto pb-2" tabIndex={0} aria-label="Hourly forecast">
            {w.hours.map((h) => (
              <li key={h.startTime} className="min-w-[5.2rem] rounded-lg bg-muted p-3 text-center text-sm">
                <p className="font-semibold">{fmtTime(h.startTime).replace(":00", "")}</p>
                <p className="mt-1 text-xl font-bold text-navy">{h.temperature}°</p>
                <p className="mt-1 text-xs text-muted-foreground">{h.probabilityOfPrecipitation?.value ?? 0}% rain</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm">
            <a className="font-semibold text-primary underline" href="https://radar.weather.gov/station/khgx/standard">
              Open live radar (KHGX, Houston)
            </a>
          </p>
        </div>
      </div>
      <h2 className="mt-10 text-2xl font-bold">7-day forecast</h2>
      <ul className="panel mt-4 divide-y divide-border">
        {w.days.map((d) => (
          <li key={d.startTime} className="grid grid-cols-[7.5rem_4rem_1fr] items-baseline gap-3 px-5 py-3.5">
            <span className="font-semibold text-navy">{d.name}</span>
            <span className="font-bold">{d.temperature}°F</span>
            <span className="text-sm">
              {d.shortForecast}
              {d.probabilityOfPrecipitation?.value ? `, ${d.probabilityOfPrecipitation.value}% chance of rain` : ""}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
export async function texasGas(): Promise<{ price: number; date: string } | null> {
  const k = process.env.EIA_API_KEY;
  if (!k) return null;
  try {
    const r = await fetch(
      `https://api.eia.gov/v2/petroleum/pri/gnd/data/?api_key=${k}&frequency=weekly&data[0]=value&facets[duoarea][]=STX&facets[product][]=EPMR&sort[0][column]=period&sort[0][direction]=desc&length=1`,
      { next: { revalidate: 43200 }, signal: AbortSignal.timeout(8000) },
    );
    const d = (await r.json()).response.data[0];
    return { price: Number(d.value), date: d.period };
  } catch {
    return null;
  }
}
