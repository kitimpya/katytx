/** Prices in US dollars. An administrator can change them in Website Settings. */
export type Prices = { featured_month: number; featured_year: number; spotlight_month: number; spotlight_year: number };
export const PRICES: Prices = { featured_month: 19, featured_year: 149, spotlight_month: 49, spotlight_year: 490 };
export const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: Number.isInteger(n) ? 0 : 2 });
