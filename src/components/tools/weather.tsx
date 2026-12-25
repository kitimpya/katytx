import "server-only";
import { Droplets, TriangleAlert, Wind } from "lucide-react";
import Link from "next/link";
import { KATY, TZ } from "@/lib/env";
import { getWeather, skyEs, toC, type Day } from "@/lib/weather";
export type WeatherView = "all" | "hourly" | "10-day" | "radar" | "es";
const PAGES: [string, string][] = [
  ["/weather/", "Today"],
  ["/weather/hourly/", "Hourly"],
  ["/weather/10-day/", "10 days"],
  ["/weather/radar/", "Radar"],
  ["/weather/77449/", "77449"],
  ["/weather/77450/", "77450"],
  ["/weather/77493/", "77493"],
  ["/weather/77494/", "77494"],
  ["/weather/clima/", "En español"],
];
const hourOf = (t: string, l: string) =>
    new Intl.DateTimeFormat(l, { timeZone: TZ, hour: "numeric", hour12: true }).format(new Date(t)),
  dayOf = (d: string, l: string) =>
    new Intl.DateTimeFormat(l, { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" }).format(
      new Date(d + "T12:00:00Z"),
    );
function Radar({ es }: { es: boolean }) {
  return (
    <figure className="panel overflow-hidden p-0">
      {/* A moving picture that the National Weather Service redraws every few minutes, so it must not be stored or resized. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="https://radar.weather.gov/ridge/standard/KHGX_loop.gif"
        width={600}
        height={550}
        loading="lazy"
        alt={es ? "Radar en movimiento del área de Houston y Katy" : "Moving rain radar for the Houston and Katy area"}
        className="mx-auto h-auto w-full max-w-[600px]"
      />
      <figcaption className="border-t border-border px-5 py-3 text-sm">
        {es ? "Radar KHGX del Servicio Meteorológico Nacional. " : "National Weather Service radar KHGX. "}
        <a className="font-semibold text-primary underline" href="https://radar.weather.gov/station/khgx/standard">
          {es ? "Abrir el radar completo" : "Open the full radar"}
        </a>
      </figcaption>
    </figure>
  );
}
function Days({ days, es }: { days: Day[]; es: boolean }) {
  const T = (x: number | null) => (x == null ? "" : es ? `${toC(x)}°C (${x}°F)` : `${x}°F`);
  return (
    <>
      <div className="panel mt-4 overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-muted text-sm text-navy">
              {(es ? ["Día", "Máxima", "Mínima", "Tiempo", "Lluvia"] : ["Day", "High", "Low", "Weather", "Rain"]).map(
                (h) => (
                  <th key={h} className="px-4 py-3 font-semibold">
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.date} className="border-t border-border">
                <th scope="row" className="px-4 py-3 font-semibold whitespace-nowrap text-navy">
                  {dayOf(d.date, es ? "es-MX" : "en-US")}
                </th>
                <td className="px-4 py-3 font-bold whitespace-nowrap">{T(d.hi)}</td>
                <td className="px-4 py-3 whitespace-nowrap">{T(d.lo)}</td>
                <td className="min-w-40 px-4 py-3">{es ? skyEs(d.text) : d.text}</td>
                <td className="px-4 py-3 whitespace-nowrap">{d.rain || "0"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {es ? "Primeros días: Servicio Meteorológico Nacional." : "First days: National Weather Service."}
        {days.some((d) => d.far) && (
          <>
            {es ? " Últimos días: " : " Last days: "}
            <a className="underline" href="https://www.met.no/en">
              MET Norway
            </a>
            {es
              ? " (CC BY 4.0). Un pronóstico de más de siete días puede cambiar mucho."
              : " (CC BY 4.0). A forecast for more than seven days ahead can change a lot."}
          </>
        )}
      </p>
    </>
  );
}
export async function Weather({
  view = "all",
  path,
  place = "Katy",
  lat = KATY.lat,
  lng = KATY.lng,
}: {
  view?: WeatherView;
  path: string;
  place?: string;
  lat?: number;
  lng?: number;
}) {
  const w = await getWeather(lat, lng),
    es = view === "es",
    loc = es ? "es-MX" : "en-US",
    nav = (
      <nav aria-label={es ? "Páginas del clima" : "Weather pages"} className="mb-6">
        <ul className="flex flex-wrap gap-2">
          {PAGES.map(([p, l]) => (
            <li key={p}>
              <Link
                href={p}
                aria-current={p === path ? "page" : undefined}
                className={`chip ${p === path ? "!border-navy !bg-navy !text-white" : ""}`}
              >
                {l}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    );
  if (!w)
    return (
      <div>
        {nav}
        <div className="panel mb-6 p-6">
          <p className="font-semibold text-navy">
            {es
              ? "El Servicio Meteorológico Nacional no responde en este momento."
              : "The National Weather Service feed is not responding right now."}
          </p>
          <p className="mt-1">
            {es ? "Vea el pronóstico en " : "See the forecast at "}
            <a
              className="text-primary underline"
              href={`https://forecast.weather.gov/MapClick.php?lat=${lat}&lon=${lng}`}
            >
              weather.gov
            </a>
            .
          </p>
        </div>
        <Radar es={es} />
      </div>
    );
  const hours = w.hours,
    n = hours[0],
    wide = view === "hourly";
  return (
    <div lang={es ? "es" : undefined}>
      {nav}
      {w.alerts.map((a, i) => (
        <div
          key={i}
          role="alert"
          className="mb-4 flex gap-3 rounded-xl border-2 border-[#B3261E] bg-[#FDECEA] p-4 text-[#5F1410]"
        >
          <TriangleAlert className="size-6 shrink-0" aria-hidden />
          <div lang="en">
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
      {view === "radar" && <Radar es={false} />}
      <div
        className={`grid gap-5 ${wide ? "" : "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]"} ${view === "radar" ? "mt-6" : ""}`}
      >
        <div className="rounded-xl bg-navy p-6 text-white">
          <p className="text-sm text-[#C9C4BB]">{es ? `Ahora en ${place}` : `This hour in ${place}`}</p>
          <p className="mt-1 text-6xl font-extrabold">{es ? `${toC(n.temperature)}°C` : `${n.temperature}°F`}</p>
          <p className="text-lg">{es ? `${n.temperature}°F, ${skyEs(n.shortForecast)}` : n.shortForecast}</p>
          <p className="mt-4 flex gap-5 text-sm">
            <span className="flex items-center gap-1.5">
              <Wind className="size-4" aria-hidden />
              {n.windSpeed} {n.windDirection}
            </span>
            <span className="flex items-center gap-1.5">
              <Droplets className="size-4" aria-hidden />
              {n.probabilityOfPrecipitation?.value ?? 0}% {es ? "lluvia" : "rain"}
            </span>
          </p>
          {!es && <p className="mt-5 text-sm leading-6 text-[#E6E2DB]">{w.now.detailedForecast}</p>}
        </div>
        {!wide && (
          <div className="panel min-w-0 p-5">
            <h2 className="text-lg font-bold">{es ? "Próximas 24 horas" : "Next 24 hours"}</h2>
            <ul
              className="mt-3 flex gap-2 overflow-x-auto pb-2"
              tabIndex={0}
              aria-label={es ? "Pronóstico por hora" : "Hourly forecast"}
            >
              {hours.slice(0, 24).map((h) => (
                <li key={h.startTime} className="min-w-[5.2rem] rounded-lg bg-muted p-3 text-center text-sm">
                  <p className="font-semibold whitespace-nowrap">{hourOf(h.startTime, loc)}</p>
                  <p className="mt-1 text-xl font-bold text-navy">{es ? toC(h.temperature) : h.temperature}°</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {h.probabilityOfPrecipitation?.value ?? 0}% {es ? "lluvia" : "rain"}
                  </p>
                </li>
              ))}
            </ul>
            {!es && (
              <p className="mt-3 text-sm">
                <Link className="font-semibold text-primary underline" href="/weather/hourly/">
                  Hour by hour for three days
                </Link>
              </p>
            )}
          </div>
        )}
      </div>
      {wide && (
        <div className="panel mt-6 overflow-x-auto">
          <table className="w-full text-left">
            <caption className="sr-only">Hourly forecast for {place}</caption>
            <thead>
              <tr className="bg-muted text-sm text-navy">
                {["Time", "Temperature", "Weather", "Rain", "Wind"].map((h) => (
                  <th key={h} className="px-4 py-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {hours.slice(0, 72).map((h) => (
                <tr key={h.startTime} className="border-t border-border">
                  <th scope="row" className="px-4 py-2 font-semibold whitespace-nowrap text-navy">
                    {new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short" }).format(new Date(h.startTime))}{" "}
                    {hourOf(h.startTime, loc)}
                  </th>
                  <td className="px-4 py-2 font-bold">{h.temperature}°F</td>
                  <td className="min-w-40 px-4 py-2">{h.shortForecast}</td>
                  <td className="px-4 py-2">{h.probabilityOfPrecipitation?.value ?? 0}%</td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    {h.windSpeed} {h.windDirection}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!wide && (
        <>
          <h2 className="mt-10 text-2xl font-bold">
            {es ? `Pronóstico de ${w.days.length} días` : `${w.days.length}-day forecast`}
          </h2>
          <Days days={w.days} es={es} />
        </>
      )}
      {(view === "all" || es) && (
        <>
          <h2 className="mt-10 mb-4 text-2xl font-bold">{es ? "Radar de lluvia" : "Live rain radar"}</h2>
          <Radar es={es} />
        </>
      )}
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
