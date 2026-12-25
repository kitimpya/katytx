"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { KATY } from "@/lib/env";
import {
  BIG_PIN,
  GROUP_PIN,
  PIN,
  colorOf,
  groupKey,
  groupUrl,
  iconOf,
  loadIcons,
  pinUrl,
  popup,
  short,
} from "./map-pins";
import { type MapProps, type Pt, esc } from "./map-shared";
const icon = (iconUrl: string, s: { w: number; h: number }) =>
  L.icon({ iconUrl, iconSize: [s.w, s.h], iconAnchor: [s.w / 2, s.h], popupAnchor: [0, -s.h + 4] });
/** How far apart two pins must be, in pixels, before they are shown one by one. */
const CELL = 52;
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
    mark = useRef<L.Marker | null>(null);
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
    for (const p of points ?? []) spots.extend([p.y, p.x]);
    const b = area.isValid() ? area : spots;
    if (fit && b.isValid())
      m.fitBounds(b, { paddingTopLeft: [40, 64], paddingBottomRight: [48, 36], maxZoom: 15, animate: false });
    // Only the pins in view are drawn, and close ones are joined, so a map with thousands of places stays quick.
    const pins = L.layerGroup().addTo(g);
    let icons: Map<string, string> | null = null,
      on = true;
    const made = new Map<string, L.Icon>(),
      once = (k: string, f: () => L.Icon) => made.get(k) ?? (made.set(k, f()), made.get(k)!);
    const draw = () => {
      if (!on || !icons) return;
      const names = icons,
        z = m.getZoom(),
        view = m.getBounds().pad(0.2),
        cells = new Map<string, Pt[]>();
      for (const p of points ?? []) {
        if (!view.contains([p.y, p.x])) continue;
        const q = m.project([p.y, p.x], z),
          k = z >= 16 ? `${p.x},${p.y},${p.n}` : `${Math.floor(q.x / CELL)},${Math.floor(q.y / CELL)}`;
        const c = cells.get(k);
        if (c) c.push(p);
        else cells.set(k, [p]);
      }
      pins.clearLayers();
      for (const c of cells.values()) {
        if (c.length > 1) {
          const sum = new Map<string, number>();
          for (const p of c) {
            const k = `${iconOf(p)}|${colorOf(p.g)}`;
            sum.set(k, (sum.get(k) ?? 0) + 1);
          }
          // The icon that most of them share, or that of the largest group when they are all different.
          const top = [...sum].sort((a, b) => b[1] - a[1])[0],
            big = new Map<string, number>();
          for (const p of c) big.set(groupKey(p), (big.get(groupKey(p)) ?? 0) + 1);
          const best = top[1] * 2 >= c.length ? top[0] : [...big].sort((a, b) => b[1] - a[1])[0][0],
            [bi, bc] = best.split("|"),
            n = short(c.length),
            at = L.latLng(c.reduce((s, p) => s + p.y, 0) / c.length, c.reduce((s, p) => s + p.x, 0) / c.length);
          L.marker(at, {
            icon: once(n + best, () => icon(groupUrl(names, bi, bc, n), GROUP_PIN)),
            alt: `${c.length} places`,
          })
            .on("click", () => m.setView(at, Math.min(z + 2, 18)))
            .addTo(pins);
          continue;
        }
        const p = c[0],
          i = iconOf(p),
          color = colorOf(p.g);
        L.marker([p.y, p.x], { icon: once(i + color, () => icon(pinUrl(names, i, color), PIN)), alt: p.n, title: p.n })
          .bindPopup(popup(p, esc))
          .addTo(pins);
      }
    };
    void loadIcons().then((x) => {
      icons = x;
      draw();
    });
    // Moving the map to make room for an opened box must not close that box.
    let open = false;
    const opened = () => void (open = true),
      closed = () => void (open = false),
      moved = () => void (open || draw());
    m.on("popupopen", opened).on("popupclose", closed).on("moveend", moved).on("zoomend", draw);
    return () => {
      on = false;
      m.off("popupopen", opened).off("popupclose", closed).off("moveend", moved).off("zoomend", draw);
    };
  }, [points, shapes, line, fit, zoom]);
  useEffect(() => {
    const m = map.current;
    mark.current?.remove();
    if (!m || !pin) return;
    let on = true;
    void loadIcons().then((icons) => {
      if (on && map.current === m)
        mark.current = L.marker([pin.lat, pin.lng], {
          icon: icon(pinUrl(icons, "MapPin", "#FA2C34", BIG_PIN), BIG_PIN),
          alt: "The place you chose",
          zIndexOffset: 1000,
        }).addTo(m);
    });
    m.setView([pin.lat, pin.lng], Math.max(m.getZoom(), 12));
    return () => void (on = false);
  }, [pin, zoom]);
  // "isolate" keeps the map's own layers under the site header.
  return <div ref={el} role="region" aria-label={label} className="isolate h-full w-full" />;
}
