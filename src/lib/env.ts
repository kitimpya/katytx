export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://explorekatytx.com").replace(/\/$/, "");
export const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
export const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
export const DB_CONNECTED = Boolean(SB_URL && SB_KEY);
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || "";
export const MAP_STYLE = process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/bright";
export const TZ = "America/Chicago";
export const KATY = { lat: 29.7858, lng: -95.8245 };
