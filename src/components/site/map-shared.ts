export type Pt = {
  n: string;
  u?: string | null;
  c?: string | null;
  g?: string;
  y: number;
  x: number;
  a?: string | null;
  /** Icon name, or the kind of attraction. */
  i?: string | null;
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
/** Marker colors. The same colors are used on the pins in /map-icons/. */
export const GROUP_COLOR: Record<string, string> = {
  Restaurants: "#CF1820",
  Shopping: "#6D3FC0",
  Services: "#17171A",
  Parks: "#2E7D32",
  Attractions: "#B45309",
  Schools: "#1565C0",
  Neighborhoods: "#00695E",
};
export const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
