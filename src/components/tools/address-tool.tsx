"use client";
import { LocateFixed, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MapView } from "@/components/site/map-view";
import { track } from "@/lib/track";
type R = {
  label: string;
  lat: number;
  lng: number;
  zip: string | null;
  county: string | null;
  in_city: boolean;
  neighborhood: { name: string; slug: string } | null;
};
const LINKS: Record<string, [string, string]> = {
  "Harris County": ["HCAD property search", "https://hcad.org/"],
  "Fort Bend County": ["FBCAD property search", "https://www.fbcad.org/"],
  "Waller County": ["WCAD property search", "https://waller-cad.org/"],
};
export function AddressTool({
  mode,
  hoods = [],
  map = true,
}: {
  mode: "zip" | "county" | "city";
  hoods?: { name: string; slug: string; zip_code: string | null }[];
  map?: boolean;
}) {
  const [q, setQ] = useState(""),
    [r, setR] = useState<R | null>(null),
    [err, setErr] = useState(""),
    [busy, setBusy] = useState(false),
    [shape, setShape] = useState<GeoJSON.FeatureCollection>(),
    router = useRouter();
  useEffect(() => {
    if (map)
      fetch(`/api/boundaries/?kind=${mode}`)
        .then((x) => x.json())
        .then(setShape)
        .catch(() => {});
  }, [mode, map]);
  const run = async (s: string) => {
    setBusy(true);
    setErr("");
    setR(null);
    track(mode === "county" ? "county_finder" : "zip_finder", { label: mode });
    try {
      const x = await fetch("/api/geocode/?" + s),
        d = await x.json();
      if (!x.ok) setErr(d.error);
      else setR(d);
    } catch {
      setErr("The lookup did not finish. Check your connection and try again.");
    }
    setBusy(false);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = q.trim();
    if (!v) return setErr("Enter an address" + (mode === "zip" ? ", ZIP code or neighborhood." : "."));
    if (mode === "zip") {
      if (/^\d{5}$/.test(v)) {
        track("zip_finder", { label: v });
        return ["77449", "77450", "77493", "77494"].includes(v)
          ? router.push(`/zip-codes/${v}/`)
          : setErr(`${v} is not one of the four main Katy ZIP codes: 77449, 77450, 77493 and 77494.`);
      }
      const h = hoods.find((x) => x.name.toLowerCase() === v.toLowerCase());
      if (h) {
        track("zip_finder", { label: h.name });
        return router.push(`/neighborhoods/${h.slug}/`);
      }
    }
    run("q=" + encodeURIComponent(v));
  };
  return (
    <div>
      <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor={"a" + mode}>
          Address
        </label>
        <input
          id={"a" + mode}
          list={mode === "zip" ? "hoods" : undefined}
          className="field !h-12 !text-base sm:flex-1"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={
            mode === "zip" ? "Address, ZIP code or neighborhood" : "Street address, such as 901 Avenue C, Katy"
          }
          autoComplete="street-address"
        />
        {mode === "zip" && (
          <datalist id="hoods">
            {hoods.map((h) => (
              <option key={h.slug} value={h.name} />
            ))}
          </datalist>
        )}
        <button className="btn btn-primary !min-h-12" disabled={busy}>
          <Search className="size-4" aria-hidden />
          {busy
            ? "Looking up…"
            : mode === "zip"
              ? "Find ZIP code"
              : mode === "county"
                ? "Find county"
                : "Check address"}
        </button>
        <button
          type="button"
          className="btn btn-outline !min-h-12"
          onClick={() =>
            navigator.geolocation?.getCurrentPosition(
              (p) => run(`lat=${p.coords.latitude}&lng=${p.coords.longitude}`),
              () => setErr("Location is off. Allow it in your browser, or type an address."),
              { timeout: 8000 },
            )
          }
        >
          <LocateFixed className="size-4" aria-hidden />
          Use my location
        </button>
      </form>
      <div aria-live="polite">
        {err && <p className="mt-3 rounded-lg bg-[#FDECEA] px-4 py-3 text-sm text-[#8C1D18]">{err}</p>}
        {r && (
          <div className="mt-4 rounded-xl border-2 border-ok bg-white p-5">
            <p className="text-sm text-muted-foreground">{r.label}</p>
            <p className="mt-1 text-2xl font-extrabold text-navy">
              {mode === "county"
                ? (r.county ?? "Outside Harris, Fort Bend and Waller counties")
                : mode === "city"
                  ? r.in_city
                    ? "Inside Katy city limits"
                    : "Not inside Katy city limits"
                  : r.zip
                    ? `ZIP code ${r.zip}`
                    : "Outside the main Katy ZIP codes"}
            </p>
            <dl className="mt-3 grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2">
              {mode !== "zip" && r.zip && (
                <div>
                  <dt className="inline font-semibold">ZIP code: </dt>
                  <dd className="inline">{r.zip}</dd>
                </div>
              )}
              {mode !== "county" && r.county && (
                <div>
                  <dt className="inline font-semibold">County: </dt>
                  <dd className="inline">{r.county}</dd>
                </div>
              )}
              {mode !== "city" && (
                <div>
                  <dt className="inline font-semibold">City of Katy: </dt>
                  <dd className="inline">{r.in_city ? "Yes" : "No"}</dd>
                </div>
              )}
              {r.neighborhood && (
                <div>
                  <dt className="inline font-semibold">Nearby neighborhood: </dt>
                  <dd className="inline">
                    <Link className="text-primary underline" href={`/neighborhoods/${r.neighborhood.slug}/`}>
                      {r.neighborhood.name}
                    </Link>
                  </dd>
                </div>
              )}
            </dl>
            <p className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-primary">
              {r.zip && ["77449", "77450", "77493", "77494"].includes(r.zip) && (
                <Link className="underline" href={`/zip-codes/${r.zip}/`}>
                  See {r.zip} guide
                </Link>
              )}
              {r.county && LINKS[r.county] && (
                <a className="underline" href={LINKS[r.county][1]} rel="noopener">
                  Confirm with {LINKS[r.county][0]}
                </a>
              )}
            </p>
          </div>
        )}
      </div>
      {map && (
        <MapView
          className="mt-5 h-[440px]"
          shapes={shape}
          pin={r}
          label={`Map of Katy ${mode === "zip" ? "ZIP codes" : mode === "county" ? "counties" : "city limits"}`}
        />
      )}
    </div>
  );
}
