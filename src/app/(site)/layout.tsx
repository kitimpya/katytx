import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { Tracker } from "@/components/site/tracker";
import { getSettings } from "@/lib/data";
import { DB_CONNECTED, GA_ID } from "@/lib/env";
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
      <Tracker ga={GA_ID} />
    </>
  );
}
