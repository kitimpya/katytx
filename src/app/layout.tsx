import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getSettings } from "@/lib/data";
import { SITE } from "@/lib/env";
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
export const viewport: Viewport = { themeColor: "#FFFFFF", width: "device-width", initialScale: 1 };
export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings().catch(() => null);
  return {
    metadataBase: new URL(SITE),
    title: { default: "Explore Katy TX", template: "%s | Explore Katy TX" },
    icons: s?.site.favicon_url ? { icon: s.site.favicon_url } : undefined,
    verification: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION
      ? { google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION }
      : undefined,
  };
}
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US" className={jakarta.variable}>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">{children}</body>
    </html>
  );
}
