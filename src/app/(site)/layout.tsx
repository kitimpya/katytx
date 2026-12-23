import { Footer } from "@/components/site/footer";
import { BottomNav } from "@/components/site/bottom-nav";
import { Header } from "@/components/site/header";
import { Translator } from "@/components/site/language";
import { Preload } from "@/components/site/preload";
import { Progress } from "@/components/site/progress";
import { Tracker } from "@/components/site/tracker";
import { getSettings } from "@/lib/data";
import { DB_CONNECTED, GA_ID, GTM_ID } from "@/lib/env";
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <>
      <Header items={s.nav.items} name={s.site.name} logo={s.site.logo_url} />
      {!DB_CONNECTED && (
        <p className="bg-[#FFF4DC] px-4 py-2.5 text-center text-sm text-[#5C3A00]">
          The database is not connected. Add the Supabase values from .env.example, then restart.
        </p>
      )}
      <main id="main">{children}</main>
      <Footer s={s} />
      <BottomNav />
      <Translator />
      <Preload />
      <Progress />
      <Tracker ga={GA_ID} gtm={GTM_ID} />
    </>
  );
}
