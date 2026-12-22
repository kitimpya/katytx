"use client";
import { useState } from "react";
import { MapView } from "@/components/site/map-view";
import { KM, straightLine } from "@/lib/calc";
import { duration } from "@/lib/format";
import { track } from "@/lib/track";
type P = { label: string; lat: number; lng: number };
type R = { a: P; b: P; miles: number; minutes?: number; line: [number, number][]; road: boolean };
const PLACES: Record<string, P> = Object.fromEntries(
  [
    ["Katy, TX", 29.7858, -95.8245],
    ["Downtown Houston, TX", 29.7604, -95.3698],
    ["Dallas, TX", 32.7767, -96.797],
    ["Austin, TX", 30.2672, -97.7431],
    ["San Antonio, TX", 29.4241, -98.4936],
    ["Galveston, TX", 29.3013, -94.7977],
    ["College Station, TX", 30.628, -96.3344],
    ["Fort Worth, TX", 32.7555, -97.3308],
    ["Corpus Christi, TX", 27.8006, -97.3964],
    ["Sugar Land, TX", 29.6197, -95.6349],
    ["Fulshear, TX", 29.6899, -95.8997],
    ["Brookshire, TX", 29.7861, -95.9511],
    ["Bush Intercontinental Airport (IAH)", 29.9844, -95.3368],
    ["Hobby Airport (HOU)", 29.6454, -95.2789],
  ].map(([l, a, b]) => [l as string, { label: l as string, lat: a as number, lng: b as number }]),
);
export function DistanceCalculator() {
  const [a, setA] = useState("Katy, TX"),
    [b, setB] = useState(""),
    [r, setR] = useState<R | null>(null),
    [err, setErr] = useState(""),
    [busy, setBusy] = useState(false);
  const find = async (s: string): Promise<P> => {
    const k = Object.keys(PLACES).find(
      (x) => x.toLowerCase() === s.trim().toLowerCase() || x.toLowerCase().split(",")[0] === s.trim().toLowerCase(),
    );
    if (k) return PLACES[k];
    const x = await fetch("/api/geocode/?q=" + encodeURIComponent(s)),
      d = await x.json();
    if (!x.ok) throw new Error(d.error);
    return d;
  };
  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!a.trim() || !b.trim()) return setErr("Enter a start and a destination.");
    setBusy(true);
    setErr("");
    track("distance_calc");
    try {
      const [p, q] = await Promise.all([find(a), find(b)]);
      const d = await fetch(`/api/route/?a=${p.lat}&b=${p.lng}&c=${q.lat}&d=${q.lng}`).then((x) => x.json());
      setR(
        d.connected && d.miles
          ? { a: p, b: q, miles: d.miles, minutes: d.minutes, line: d.line, road: true }
          : {
              a: p,
              b: q,
              miles: straightLine(p, q),
              line: [
                [p.lng, p.lat],
                [q.lng, q.lat],
              ],
              road: false,
            },
      );
    } catch (x) {
      setErr(x instanceof Error && x.message ? x.message : "The lookup did not finish. Try again.");
    }
    setBusy(false);
  };
  return (
    <div>
      <form onSubmit={go} className="panel grid gap-3 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="text-sm font-medium">
          From
          <input className="field mt-1" list="places" value={a} onChange={(e) => setA(e.target.value)} />
        </label>
        <label className="text-sm font-medium">
          To
          <input
            className="field mt-1"
            list="places"
            value={b}
            onChange={(e) => setB(e.target.value)}
            placeholder="City or full street address"
          />
        </label>
        <datalist id="places">
          {Object.keys(PLACES).map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
        <button className="btn btn-primary" disabled={busy}>
          {busy ? "Working…" : "Get distance"}
        </button>
      </form>
      <div aria-live="polite">
        {err && <p className="mt-3 rounded-lg bg-[#FDECEA] px-4 py-3 text-sm text-[#8C1D18]">{err}</p>}
        {r && (
          <>
            <div className="mt-5 flex flex-wrap gap-x-12 gap-y-4">
              <div>
                <p className="text-sm text-muted-foreground">
                  {r.road ? "Driving distance" : "Straight-line distance"}
                </p>
                <p className="text-3xl font-extrabold text-navy">{r.miles.toFixed(1)} miles</p>
                <p>{(r.miles * KM).toFixed(1)} km</p>
              </div>
              {r.road ? (
                <div>
                  <p className="text-sm text-muted-foreground">Drive time without traffic</p>
                  <p className="text-3xl font-extrabold text-navy">{duration(r.minutes!)}</p>
                </div>
              ) : (
                <p className="max-w-sm self-center text-sm">
                  Driving directions are not connected right now, so this is the distance in a straight line. The drive
                  will be longer.
                </p>
              )}
            </div>
            <MapView
              className="mt-5 h-[380px]"
              line={r.line}
              points={[
                { n: r.a.label, y: r.a.lat, x: r.a.lng },
                { n: r.b.label, y: r.b.lat, x: r.b.lng },
              ]}
            />
          </>
        )}
      </div>
    </div>
  );
}
