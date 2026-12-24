import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { getSettings } from "@/lib/data";
import { GOOGLE_VERIFICATION, SITE } from "@/lib/env";
const jakarta = localFont({
  src: "../fonts/plus-jakarta-sans-latin-wght-normal.woff2",
  weight: "200 800",
  variable: "--font-jakarta",
  display: "swap",
});
export const viewport: Viewport = { themeColor: "#FFFFFF", width: "device-width", initialScale: 1 };
export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings().catch(() => null);
  return {
    metadataBase: new URL(SITE),
    title: { default: "Explore Katy TX", template: "%s | Explore Katy TX" },
    icons: s?.site.favicon_url ? { icon: s.site.favicon_url } : undefined,
    verification: GOOGLE_VERIFICATION.length ? { google: GOOGLE_VERIFICATION } : undefined,
  };
}
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US" className={jakarta.variable}>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">{children}</body>
    </html>
  );
}
