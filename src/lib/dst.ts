import { TZ } from "./env";
const nth = (y: number, m: number, n: number) => {
  const f = new Date(Date.UTC(y, m, 1)).getUTCDay();
  return new Date(Date.UTC(y, m, 1 + ((7 - f) % 7) + (n - 1) * 7)).toISOString().slice(0, 10);
};
/** US rule: second Sunday in March to first Sunday in November. */
export function dst(d: Date) {
  const on = /CDT|GMT-5/.test(new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "short" }).format(d)),
    iso = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d),
    y = +iso.slice(0, 4);
  const dates = [nth(y, 2, 2), nth(y, 10, 1), nth(y + 1, 2, 2)];
  return { on, next: on ? dates[1] : dates.find((x) => x > iso && x.slice(5, 7) === "03")! };
}
