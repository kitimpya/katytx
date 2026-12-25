import { ICON_FILE, ICON_NAMES } from "./icon-data";
import { KIND_ICON } from "./icon";
import { GROUP_COLOR, type Pt } from "./map-shared";
const GROUP_ICON: Record<string, string> = {
  Restaurants: "UtensilsCrossed",
  Shopping: "ShoppingBag",
  Services: "Store",
  Parks: "Trees",
  Attractions: "FerrisWheel",
  Schools: "GraduationCap",
  Neighborhoods: "House",
};
const known = new Set(ICON_NAMES);
export const iconOf = (p: Pt) => {
  const n = p.i ? (KIND_ICON[p.i] ?? p.i) : "";
  return known.has(n) ? n : (GROUP_ICON[p.g ?? ""] ?? "MapPin");
};
/** The size of a pin in pixels. Its tip is at the bottom in the middle. */
export const PIN = { w: 34, h: 41 },
  BIG_PIN = { w: 46, h: 55 },
  GROUP_PIN = { w: 50, h: 50 };
const INK = "#17171A",
  DROP = "M24 1.5C11.6 1.5 1.5 11.5 1.5 23.8 1.5 38.5 24 56 24 56s22.5-17.5 22.5-32.2C46.5 11.500 36.4 1.500 24 1.500Z";
let sheet: Promise<Map<string, string>> | null = null;
/** The site's own icons, read once from the file that the pages use. */
export const loadIcons = () =>
  (sheet ??= fetch(ICON_FILE)
    .then((r) => (r.ok ? r.text() : ""))
    .then((t) => new Map([...t.matchAll(/<symbol id="(\w+)"[^>]*>([\s\S]*?)<\/symbol>/g)].map((m) => [m[1], m[2]])))
    .catch(() => {
      sheet = null;
      return new Map<string, string>();
    }));
const url = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
  drop = (color: string, w: number, h: number, inside: string) =>
    url(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 48 58"><path fill="${color}" stroke="#fff" stroke-width="2.5" d="${DROP}"/>${inside}</svg>`,
    );
export const colorOf = (g?: string) => GROUP_COLOR[g ?? ""] ?? INK;
/** One drop-shaped pin with an icon in it. */
export const pinUrl = (icons: Map<string, string>, icon: string, color: string, size = PIN) =>
  drop(
    color,
    size.w,
    size.h,
    `<g transform="translate(11 10.500) scale(1.083)" fill="none" stroke="#fff" stroke-width="2.750" stroke-linecap="round" stroke-linejoin="round">${icons.get(icon) ?? icons.get("MapPin") ?? ""}</g>`,
  );
/** A larger pin for several places that are close together: the icon most of them share, with a badge for how many. */
export const groupUrl = (icons: Map<string, string>, icon: string, color: string, n?: string) =>
  url(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${GROUP_PIN.w}" height="${GROUP_PIN.h}" viewBox="0 0 64 64"><g transform="translate(8 6)"><path fill="${color}" stroke="#fff" stroke-width="2.5" d="${DROP}"/><g transform="translate(11 10.500) scale(1.083)" fill="none" stroke="#fff" stroke-width="2.750" stroke-linecap="round" stroke-linejoin="round">${icons.get(icon) ?? icons.get("MapPin") ?? ""}</g></g><rect x="33" y="1.500" width="29.500" height="19" rx="9.500" fill="#fff" stroke="${color}" stroke-width="2.500"/>${n ? `<text x="47.750" y="15.500" text-anchor="middle" font-family="system-ui,sans-serif" font-size="${n.length > 3 ? 10.5 : 12.5}" font-weight="800" fill="${INK}">${n}</text>` : ""}</svg>`,
  );
/** One icon and color for each large group, used where a map mixes many kinds of places. */
export const groupKey = (p: Pt) => `${GROUP_ICON[p.g ?? ""] ?? iconOf(p)}|${colorOf(p.g)}`;
export const short = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n));
/** An image twice its shown size, so that it is sharp on a phone. */
export const picture = (src: string, size: { w: number; h: number }) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image(size.w * 2, size.h * 2);
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src.replace(
      /width%3D%22[\d.]+%22%20height%3D%22[\d.]+%22/,
      `width%3D%22${size.w * 2}%22%20height%3D%22${size.h * 2}%22`,
    );
  });
export const popup = (p: Pt, esc: (s: string) => string) =>
  `<strong style="color:#17171A;font-size:15px">${esc(p.n)}</strong><div style="color:#5C5A57;margin:2px 0">${esc(p.c || "")}</div>${p.a ? `<div>${esc(p.a)}</div>` : ""}<div style="margin-top:8px;display:flex;gap:14px;font-weight:600">${p.u ? `<a href="${esc(p.u)}" style="color:#CF1820">Details</a>` : ""}<a href="https://www.google.com/maps/dir/?api=1&destination=${p.y},${p.x}" target="_blank" rel="noopener" style="color:#CF1820">Directions</a></div>`;
