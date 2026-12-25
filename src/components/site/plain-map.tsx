"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { KATY } from "@/lib/env";
import { GROUP_COLOR, type MapProps, esc } from "./map-shared";
/** A map made of plain pictures, for browsers where WebGL is missing or switched off. */
export default function PlainMap({
  points,
  shapes,
  line,
  fit = true,
  zoom = 11,
  label = "Map of Katy, Texas",
  pin,
}: MapProps) {
  const el = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null),
    drawn = useRef<L.LayerGroup | null>(null),
    mark = useRef<L.CircleMarker | null>(null);
  useEffect(() => {
    const m = L.map(el.current!, {
      preferCanvas: true,
      scrollWheelZoom: false,
      zoomControl: false,
      // One finger scrolls the page on a phone, as on the main map. The buttons and two fingers still zoom.
      dragging: !L.Browser.mobile,
    }).setView([KATY.lat, KATY.lng], zoom);
    L.control.zoom({ position: "topright" }).addTo(m);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m);
    drawn.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
  }, [zoom]);
  useEffect(() => {
    const m = map.current,
      g = drawn.current;
    if (!m || !g) return;
    g.clearLayers();
    const area = L.latLngBounds([]),
      spots = L.latLngBounds([]);
    if (shapes?.features.length) {
      const s = L.geoJSON(shapes, {
        style: (f) => {
          const k = f?.properties?.kind;
          return {
            color: k === "city" ? "#B45309" : k === "zip" ? "#1565C0" : "#00695E",
            weight: 2.5,
            fillOpacity: 0.1,
          };
        },
        onEachFeature: (f, l) => void (f.properties?.name && l.bindTooltip(esc(String(f.properties.name)))),
      }).addTo(g);
      area.extend(s.getBounds());
    }
    if (line?.length) {
      const s = L.polyline(
        line.map(([x, y]) => [y, x] as [number, number]),
        { color: "#CF1820", weight: 5 },
      ).addTo(g);
      area.extend(s.getBounds());
    }
    for (const p of points ?? []) {
      L.circleMarker([p.y, p.x], {
        radius: 7,
        color: "#fff",
        weight: 2,
        fillColor: GROUP_COLOR[p.g ?? ""] ?? "#17171A",
        fillOpacity: 1,
      })
        .bindPopup(
          `<strong style="color:#17171A;font-size:15px">${esc(p.n)}</strong><div style="color:#5C5A57;margin:2px 0">${esc(p.c || "")}</div>${p.a ? `<div>${esc(p.a)}</div>` : ""}<div style="margin-top:8px;display:flex;gap:14px;font-weight:600">${p.u ? `<a href="${esc(p.u)}" style="color:#CF1820">Details</a>` : ""}<a href="https://www.google.com/maps/dir/?api=1&destination=${p.y},${p.x}" target="_blank" rel="noopener" style="color:#CF1820">Directions</a></div>`,
        )
        .addTo(g);
      spots.extend([p.y, p.x]);
    }
    const b = area.isValid() ? area : spots;
    if (fit && b.isValid()) m.fitBounds(b, { padding: [44, 44], maxZoom: 15, animate: false });
  }, [points, shapes, line, fit, zoom]);
  useEffect(() => {
    const m = map.current;
    mark.current?.remove();
    if (!m || !pin) return;
    mark.current = L.circleMarker([pin.lat, pin.lng], {
      radius: 10,
      color: "#fff",
      weight: 3,
      fillColor: "#FA2C34",
      fillOpacity: 1,
    }).addTo(m);
    m.setView([pin.lat, pin.lng], Math.max(m.getZoom(), 12));
  }, [pin, zoom]);
  // "isolate" keeps the map's own layers under the site header.
  return <div ref={el} role="region" aria-label={label} className="isolate h-full w-full" />;
}
