"use client";
import { useEffect, useMemo, useState, useRef } from "react";
import { MapView } from "@/components/site/map-view";
import type { Pt } from "@/components/site/map-canvas";
import { track } from "@/lib/track";
const G = ["Attractions", "Parks", "Restaurants", "Shopping", "Services", "Schools", "Neighborhoods"];
export function ExploreMap({
  className = "h-[520px]",
  layers = true,
  start = ["Attractions", "Parks", "Restaurants"],
}: {
  className?: string;
  layers?: boolean;
  start?: string[];
}) {
  const [all, setAll] = useState<Pt[] | null>(null),
    [err, setErr] = useState(false),
    [on, setOn] = useState<string[]>(start),
    [layer, setLayer] = useState(""),
    [shape, setShape] = useState<GeoJSON.FeatureCollection>();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const load = () =>
      fetch("/api/map/")
        .then((r) => {
          if (!r.ok) throw 0;
          return r.json();
        })
        .then(setAll)
        .catch(() => setErr(true));
    // The list of places is large, so it waits until the map is nearly in view.
    const o = new IntersectionObserver(
      (e) => {
        if (!e.some((x) => x.isIntersecting)) return;
        o.disconnect();
        load();
      },
      { rootMargin: "600px" },
    );
    if (box.current) o.observe(box.current);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    if (layer)
      fetch(`/api/boundaries/?kind=${layer}`)
        .then((r) => r.json())
        .then(setShape)
        .catch(() => {});
  }, [layer]);
  const pts = useMemo(() => (all ?? []).filter((p) => on.includes(p.g!)), [all, on]);
  return (
    <div ref={box}>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Show on map">
        {G.map((g) => (
          <button
            key={g}
            type="button"
            className="chip"
            aria-pressed={on.includes(g)}
            onClick={() => {
              setOn((x) => (x.includes(g) ? x.filter((y) => y !== g) : [...x, g]));
              track("map_interaction", { label: g });
            }}
          >
            {g}
          </button>
        ))}
      </div>
      {layers && (
        <label className="mb-3 flex items-center gap-2 text-sm font-medium">
          Show boundaries
          <select className="field !h-10 !w-auto" value={layer} onChange={(e) => setLayer(e.target.value)}>
            <option value="">None</option>
            <option value="city">Katy city limits</option>
            <option value="zip">ZIP codes</option>
            <option value="county">Counties</option>
          </select>
        </label>
      )}
      <MapView className={className} points={pts} shapes={layer ? shape : undefined} fit={false} zoom={10.6} />
      <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">
        {err
          ? "Places could not be loaded. Refresh to try again."
          : all
            ? `${pts.length.toLocaleString("en-US")} places shown. Zoom in or tap a circle to open it.`
            : "Loading places…"}
      </p>
    </div>
  );
}
