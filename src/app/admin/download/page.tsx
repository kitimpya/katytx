import { DownloadForm } from "@/components/dash/download-form";
import { Head } from "@/components/dash/kit";
import { requireAdmin } from "@/lib/auth";
import { userDb } from "@/lib/supabase/server";
export const metadata = { title: "Download Businesses" };
export default async function P() {
  await requireAdmin();
  const db = await userDb(),
    n = (s?: string) => {
      const q = db.from("businesses").select("id", { count: "exact", head: true });
      return s ? q.eq("status", s) : q;
    },
    [all, live, { data: c }] = await Promise.all([
      n(),
      n("published"),
      db.from("categories").select("id,name,section").order("name"),
    ]);
  return (
    <>
      <Head title="Download Businesses" sub="Every business in one CSV file. It opens in Excel and Google Sheets." />
      <DownloadForm all={all.count ?? 0} live={live.count ?? 0} cats={c ?? []} />
    </>
  );
}
