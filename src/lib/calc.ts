export function fuelCost(miles: number, price: number, mpg: number, roundTrip: boolean) {
  if (!(miles > 0 && price > 0 && mpg > 0)) return null;
  const m = miles * (roundTrip ? 2 : 1);
  return { miles: m, gallons: m / mpg, cost: (m / mpg) * price };
}
export const KM = 1.609344;
export function straightLine(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = Math.PI / 180,
    dLat = (b.lat - a.lat) * r,
    dLng = (b.lng - a.lng) * r,
    h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 3958.7613 * 2 * Math.asin(Math.sqrt(h));
}
