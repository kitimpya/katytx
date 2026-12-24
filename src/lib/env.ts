// Read through a variable, so the values come from the server when it starts and not from the build.
const E = process.env;
// The site answers on www. Without www it does not, so links, canonicals and sitemaps must never use that form.
export const SITE = (E.NEXT_PUBLIC_SITE_URL || "https://www.explorekatytx.com")
  .replace(/\/$/, "")
  .replace(/^https?:\/\/(www\.)?explorekatytx\.com$/, "https://www.explorekatytx.com");
export const SB_URL = E.NEXT_PUBLIC_SUPABASE_URL || "";
export const SB_KEY = E.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
export const DB_CONNECTED = Boolean(SB_URL && SB_KEY);
/** Google Tag Manager, one or more containers with commas between. Each sends visits to Google Analytics, so NEXT_PUBLIC_GA_ID is not needed as well. */
export const GTM_ID = E.NEXT_PUBLIC_GTM_ID || "GTM-NX8JVB5X,GTM-M8G734S7";
export const GA_ID = E.NEXT_PUBLIC_GA_ID || "";
export const MAP_STYLE = process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/bright";
export const TZ = "America/Chicago";
export const KATY = { lat: 29.7858, lng: -95.8245 };
/** Search Console codes, with commas between. Google needs each one to stay for as long as that owner uses it. */
export const GOOGLE_VERIFICATION = (
  E.NEXT_PUBLIC_GOOGLE_VERIFICATION ||
  "ew7m0L3FTmWXVoKYDI_bG1ZZkKI3vqsCw5szXifD3eM,h2zc3jFoJ8phdHPRz_waTZ04rujQLYWmef9Eggc_lpQ"
)
  .split(",")
  .map((x) => x.trim())
  .filter(Boolean);
