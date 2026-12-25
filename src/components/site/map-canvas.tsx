"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { KATY, MAP_STYLE } from "@/lib/env";
import {
  BIG_PIN,
  GROUP_PIN,
  PIN,
  colorOf,
  groupKey,
  groupUrl,
  iconOf,
  loadIcons,
  picture,
  pinUrl,
  popup,
} from "./map-pins";
import { type MapProps, type Pt, esc } from "./map-shared";
export type { MapProps, Pt } from "./map-shared";
export { GROUP_COLOR } from "./map-shared";
const PlainMap = dynamic(() => import("./plain-map"), { ssr: false });
maplibregl.setWorkerUrl("/vendor/maplibre-gl-worker.mjs");
const SLOTS = [0, 1, 2, 3, 4, 5, 6, 7];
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
    // The graphics card can also give up later, for example on a phone with little memory.
    m.on("webglcontextlost", () => setFailed(true));
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    m.on("load", () => {
      const empty: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };
      m.addSource("shapes", { type: "geojson", data: empty });
      m.addSource("line", { type: "geojson", data: empty });
      m.addSource("pts", {
        type: "geojson",
        data: empty,
        cluster: true,
        clusterRadius: 50,
        clusterMaxZoom: 14,
        // How many places of each kind a group holds, to show the icon that most of them share.
        clusterProperties: Object.fromEntries(
          SLOTS.map((i) => [`k${i}`, ["+", ["case", ["==", ["get", "slot"], i], 1, 0]]]),
        ),
      });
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
        paint: { "text-color": "#17171A", "text-halo-color": "#fff", "text-halo-width": 2 },
      });
      m.addLayer({
        id: "route",
        type: "line",
        source: "line",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#CF1820", "line-width": 5 },
      });
      m.addLayer({
        id: "clusters",
        type: "symbol",
        source: "pts",
        filter: ["has", "point_count"],
        layout: {
          "icon-image": "",
          "icon-anchor": "bottom",
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
          "text-field": ["get", "point_count_abbreviated"],
          "text-size": 11,
          "text-font": ["Noto Sans Bold"],
          "text-offset": [1.12, -3.72],
          "text-allow-overlap": true,
          "text-ignore-placement": true,
        },
        paint: { "text-color": "#17171A" },
      });
      m.addLayer({
        id: "pt",
        type: "symbol",
        source: "pts",
        filter: ["!", ["has", "point_count"]],
        layout: {
          "icon-image": ["get", "pin"],
          "icon-anchor": "bottom",
          "icon-size": ["interpolate", ["linear"], ["zoom"], 9, 0.85, 14, 1.1],
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
          "symbol-z-order": "viewport-y",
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
        const c = (f.geometry as GeoJSON.Point).coordinates as [number, number];
        new maplibregl.Popup({ offset: [0, -PIN.h], maxWidth: "260px" })
          .setLngLat(c)
          .setHTML(popup({ ...(f.properties as Pt), y: c[1], x: c[0] }, esc))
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
    let on = true;
    const pinOf = (p: Pt) => `${iconOf(p)}|${colorOf(p.g)}`,
      few = new Set((points ?? []).map(pinOf)).size <= SLOTS.length,
      kinds = [...new Set((points ?? []).map(few ? pinOf : groupKey))].slice(0, SLOTS.length),
      list = (points ?? []).map((p) => ({ ...p, pin: pinOf(p), slot: kinds.indexOf((few ? pinOf : groupKey)(p)) }));
    // Each pin is drawn before the places are put on the map, so none shows up without its icon.
    void loadIcons().then(async (icons) => {
      const add = async (id: string, src: string, size: { w: number; h: number }) => {
        if (m.hasImage(id)) return;
        const img = await picture(src, size).catch(() => null);
        if (img && map.current === m && !m.hasImage(id)) m.addImage(id, img, { pixelRatio: 2 });
      };
      await Promise.all([
        ...kinds.map((k) => {
          const [icon, color] = k.split("|");
          return add(`group:${k}`, groupUrl(icons, icon, color), GROUP_PIN);
        }),
        ...[...new Set(list.map((p) => p.pin))].map((k) => {
          const [icon, color] = k.split("|");
          return add(k, pinUrl(icons, icon, color), PIN);
        }),
      ]);
      if (!on || map.current !== m) return;
      if (kinds.length)
        m.setLayoutProperty("clusters", "icon-image", [
          "case",
          ...kinds.flatMap((k, i) => [
            ["all", ...kinds.map((_, j) => [">=", ["get", `k${i}`], ["get", `k${j}`]])],
            `group:${k}`,
          ]),
          `group:${kinds[0]}`,
        ] as unknown as string);
      (m.getSource("pts") as maplibregl.GeoJSONSource).setData({
        type: "FeatureCollection",
        features: list.map((p) => ({
          type: "Feature",
          properties: p,
          geometry: { type: "Point", coordinates: [p.x, p.y] },
        })),
      });
    });
    const stop = () => void (on = false);
    (m.getSource("shapes") as maplibregl.GeoJSONSource).setData(shapes ?? { type: "FeatureCollection", features: [] });
    (m.getSource("line") as maplibregl.GeoJSONSource).setData(
      line?.length
        ? { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: line } }
        : { type: "FeatureCollection", features: [] },
    );
    if (!fit) return stop;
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
    if (!b.isEmpty())
      m.fitBounds(b, { padding: { top: 64, bottom: 36, left: 40, right: 48 }, maxZoom: 15, duration: 0 });
    return stop;
  }, [points, shapes, line, fit, ready]);
  useEffect(() => {
    const m = map.current;
    marker.current?.remove();
    if (m && ready && pin) {
      const img = document.createElement("img");
      img.alt = "";
      img.width = BIG_PIN.w;
      img.height = BIG_PIN.h;
      void loadIcons().then((icons) => (img.src = pinUrl(icons, "MapPin", "#FA2C34", BIG_PIN)));
      marker.current = new maplibregl.Marker({ element: img, anchor: "bottom" }).setLngLat([pin.lng, pin.lat]).addTo(m);
      m.easeTo({ center: [pin.lng, pin.lat], zoom: Math.max(m.getZoom(), 12) });
    }
  }, [pin, ready]);
  if (failed) return <PlainMap {...{ points, shapes, line, fit, zoom, label, pin }} />;
  return <div ref={el} role="region" aria-label={label} className="h-full w-full" />;
}
