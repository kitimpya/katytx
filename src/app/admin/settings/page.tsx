import Link from "@/components/dash/link";
import { Card, Head } from "@/components/dash/kit";
import { SettingsForms } from "@/components/dash/settings-forms";
import { requireAdmin } from "@/lib/auth";
import { getArticles, getSettings } from "@/lib/data";
import { GA_ID, GTM_ID } from "@/lib/env";
import { userDb } from "@/lib/supabase/server";
export const metadata = { title: "Website Settings" };
export default async function P() {
  await requireAdmin();
  const [s, a, { data: f }] = await Promise.all([
      getSettings(),
      getArticles(),
      (await userDb()).from("businesses").select("id,name").eq("featured", true).order("name"),
    ]),
    c: [string, boolean, string][] = [
      [
        "Analytics and forms (SUPABASE_SECRET_KEY)",
        !!process.env.SUPABASE_SECRET_KEY,
        "Needed for visit tracking, contact forms and account deletion.",
      ],
      [
        "Google Analytics through Tag Manager (NEXT_PUBLIC_GTM_ID)",
        !!(GTM_ID || GA_ID),
        "Counts visits on the real website only.",
      ],
      [
        "Driving directions (ROUTING_URL)",
        !!process.env.ROUTING_URL,
        "Optional. Without it, the distance tool shows straight-line distance.",
      ],
      ["Texas gas price (EIA_API_KEY)", !!process.env.EIA_API_KEY, "Optional and free."],
    ];
  return (
    <>
      <Head title="Website Settings" />
      <SettingsForms s={s} featured={f ?? []} articles={a.map((x) => ({ id: x.id, title: x.title }))} />
      <div className="mt-5 max-w-4xl">
        <Card title="Connections">
          <ul className="divide-y divide-border">
            {c.map(([l, on, h]) => (
              <li key={l} className="flex items-center justify-between gap-4 py-3 text-sm">
                <span>
                  <strong className="text-navy">{l}</strong>
                  <span className="block text-muted-foreground">{h}</span>
                </span>
                <span className={`font-bold ${on ? "text-ok" : "text-[#6B4700]"}`}>
                  {on ? "Connected" : "Not connected"}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm">
            These are set as environment variables in HCode. Featured categories are chosen in{" "}
            <Link className="text-primary underline" href="/admin/categories/">
              Categories
            </Link>
            .
          </p>
        </Card>
      </div>
    </>
  );
}
