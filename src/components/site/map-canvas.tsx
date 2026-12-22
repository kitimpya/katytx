"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { KATY, MAP_STYLE } from "@/lib/env";
export type Pt = {
  n: string;
  u?: string | null;
  c?: string | null;
  g?: string;
  y: number;
  x: number;
  a?: string | null;
};
export type MapProps = {
  points?: Pt[];
  shapes?: GeoJSON.FeatureCollection;
  line?: [number, number][];
  fit?: boolean;
  zoom?: number;
  label?: string;
  pin?: { lat: number; lng: number } | null;
};
maplibregl.setWorkerUrl("/vendor/maplibre-gl-worker.mjs");
const COLORS = [
  "match",
  ["get", "g"],
  "Restaurants",
  "#B45309",
  "Shopping",
  "#7C5CBF",
  "Parks",
  "#2E7D32",
  "Attractions",
  "#C2185B",
  "Schools",
  "#1565C0",
  "Neighborhoods",
  "#102A43",
  "#00695E",
] as unknown as string;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export default function MapCanvas({
  points,
  shapes,
  line,
  fit = true,
  zoom = 11,
  label = "Map of Katy, Texas",
  pin,
}: MapProps) {
  const el = useRef<HTMLDivElement>(null),
    map = useRef<maplibregl.Map | null>(null),
    marker = useRef<maplibregl.Marker | null>(null),
    [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    let m: maplibregl.Map;
    try {
      m = new maplibregl.Map({
        container: el.current!,
        style: MAP_STYLE,
        center: [KATY.lng, KATY.lat],
        zoom,
        cooperativeGestures: true,
        attributionControl: { compact: true },
      });
    } catch {
      queueMicrotask(() => setFailed(true));
      return;
    }
    map.current = m;
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    m.on("load", () => {
      const empty: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };
      m.addSource("shapes", { type: "geojson", data: empty });
      m.addSource("line", { type: "geojson", data: empty });
      m.addSource("pts", { type: "geojson", data: empty, cluster: true, clusterRadius: 44, clusterMaxZoom: 14 });
      m.addLayer({
        id: "fill",
        type: "fill",
        source: "shapes",
        paint: {
          "fill-color": ["match", ["get", "kind"], "city", "#F59E0B", "zip", "#1565C0", "#00897B"],
          "fill-opacity": 0.1,
        },
      });
      m.addLayer({
        id: "outline",
        type: "line",
        source: "shapes",
        paint: {
          "line-color": ["match", ["get", "kind"], "city", "#B45309", "zip", "#1565C0", "#00695E"],
          "line-width": 2.5,
        },
      });
      m.addLayer({
        id: "shape-label",
        type: "symbol",
        source: "shapes",
        layout: { "text-field": ["get", "name"], "text-size": 14, "text-font": ["Noto Sans Bold"] },
        paint: { "text-color": "#102A43", "text-halo-color": "#fff", "text-halo-width": 2 },
      });
      m.addLayer({
        id: "route",
        type: "line",
        source: "line",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#1565C0", "line-width": 5 },
      });
      m.addLayer({
        id: "clusters",
        type: "circle",
        source: "pts",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#102A43",
          "circle-radius": ["step", ["get", "point_count"], 16, 25, 21, 150, 28],
          "circle-stroke-color": "#fff",
          "circle-stroke-width": 2,
        },
      });
      m.addLayer({
        id: "count",
        type: "symbol",
        source: "pts",
        filter: ["has", "point_count"],
        layout: { "text-field": ["get", "point_count_abbreviated"], "text-size": 13, "text-font": ["Noto Sans Bold"] },
        paint: { "text-color": "#fff" },
      });
      m.addLayer({
        id: "pt",
        type: "circle",
        source: "pts",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": COLORS,
          "circle-radius": 8,
          "circle-stroke-color": "#fff",
          "circle-stroke-width": 2.5,
        },
      });
      m.on("click", "clusters", async (e) => {
        const f = m.queryRenderedFeatures(e.point, { layers: ["clusters"] })[0];
        if (!f) return;
        const z = await (m.getSource("pts") as maplibregl.GeoJSONSource).getClusterExpansionZoom(
          f.properties.cluster_id,
        );
        m.easeTo({ center: (f.geometry as GeoJSON.Point).coordinates as [number, number], zoom: z + 0.3 });
      });
      m.on("click", "pt", (e) => {
        const f = e.features?.[0];
        if (!f) return;
        const p = f.properties,
          c = (f.geometry as GeoJSON.Point).coordinates as [number, number];
        new maplibregl.Popup({ offset: 12, maxWidth: "260px" })
          .setLngLat(c)
          .setHTML(
            `<strong style="color:#102A43;font-size:15px">${esc(p.n)}</strong><div style="color:#52637A;margin:2px 0">${esc(p.c || "")}</div>${p.a ? `<div>${esc(p.a)}</div>` : ""}<div style="margin-top:8px;display:flex;gap:14px;font-weight:600">${p.u ? `<a href="${esc(p.u)}" style="color:#1565C0">Details</a>` : ""}<a href="https://www.google.com/maps/dir/?api=1&destination=${c[1]},${c[0]}" target="_blank" rel="noopener" style="color:#1565C0">Directions</a></div>`,
          )
          .addTo(m);
      });
      for (const l of ["clusters", "pt"]) {
        m.on("mouseenter", l, () => (m.getCanvas().style.cursor = "pointer"));
        m.on("mouseleave", l, () => (m.getCanvas().style.cursor = ""));
      }
      setReady(true);
    });
    return () => {
      m.remove();
      map.current = null;
    };
  }, [zoom]);
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    (m.getSource("pts") as maplibregl.GeoJSONSource).setData({
      type: "FeatureCollection",
      features: (points ?? []).map((p) => ({
        type: "Feature",
        properties: { ...p },
        geometry: { type: "Point", coordinates: [p.x, p.y] },
      })),
    });
    (m.getSource("shapes") as maplibregl.GeoJSONSource).setData(shapes ?? { type: "FeatureCollection", features: [] });
    (m.getSource("line") as maplibregl.GeoJSONSource).setData(
      line?.length
        ? { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: line } }
        : { type: "FeatureCollection", features: [] },
    );
    if (!fit) return;
    const b = new maplibregl.LngLatBounds();
    line?.forEach((c) => b.extend(c));
    shapes?.features.forEach((f) => {
      const walk = (a: unknown): void => {
        if (Array.isArray(a)) {
          if (typeof a[0] === "number") b.extend(a as [number, number]);
          else a.forEach(walk);
        }
      };
      walk((f.geometry as GeoJSON.Polygon).coordinates);
    });
    if (b.isEmpty()) points?.forEach((p) => b.extend([p.x, p.y]));
    if (!b.isEmpty()) m.fitBounds(b, { padding: 44, maxZoom: 15, duration: 0 });
  }, [points, shapes, line, fit, ready]);
  useEffect(() => {
    const m = map.current;
    marker.current?.remove();
    if (m && ready && pin) {
      marker.current = new maplibregl.Marker({ color: "#D13B32" }).setLngLat([pin.lng, pin.lat]).addTo(m);
      m.easeTo({ center: [pin.lng, pin.lat], zoom: Math.max(m.getZoom(), 12) });
    }
  }, [pin, ready]);
  if (failed)
    return (
      <p className="grid h-full place-items-center p-6 text-center text-muted-foreground">
        Your browser could not start the map. The list on this page has the same places.
      </p>
    );
  return <div ref={el} role="region" aria-label={label} className="h-full w-full" />;
}
