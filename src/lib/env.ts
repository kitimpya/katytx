// Read through a variable, so the values come from the server when it starts and not from the build.
const E = process.env;
// The site answers on www. Without www it does not, so links, canonicals and sitemaps must never use that form.
export const SITE = (E.NEXT_PUBLIC_SITE_URL || "https://www.explorekatytx.com")
  .replace(/\/$/, "")
  .replace(/^https?:\/\/(www\.)?explorekatytx\.com$/, "https://www.explorekatytx.com");
export const SB_URL = E.NEXT_PUBLIC_SUPABASE_URL || "";
export const SB_KEY = E.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
export const DB_CONNECTED = Boolean(SB_URL && SB_KEY);
export const GA_ID = E.NEXT_PUBLIC_GA_ID || "";
export const MAP_STYLE = process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/bright";
export const TZ = "America/Chicago";
export const KATY = { lat: 29.7858, lng: -95.8245 };
export const GOOGLE_VERIFICATION = E.NEXT_PUBLIC_GOOGLE_VERIFICATION || "";
