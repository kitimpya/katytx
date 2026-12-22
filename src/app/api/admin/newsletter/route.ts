import { toCsv } from "@/lib/admin/import";
import { getMe } from "@/lib/auth";
import { userDb } from "@/lib/supabase/server";
export async function GET() {
  const me = await getMe();
  if (!me?.roles.includes("admin")) return new Response("Administrator access required", { status: 403 });
  const db = await userDb(),
    rows: Record<string, string | null>[] = [];
  for (let i = 0; ; i += 1000) {
    const { data, error } = await db
      .from("newsletter_subscribers")
      .select("email,lang,status,created_at,confirmed_at,unsubscribed_at")
      .order("created_at")
      .range(i, i + 999);
    if (error) return new Response(error.message, { status: 500 });
    rows.push(...data);
    if (data.length < 1000) break;
  }
  const c = ["email", "lang", "status", "created_at", "confirmed_at", "unsubscribed_at"];
  return new Response(
    toCsv(
      c,
      rows.map((r) => c.map((k) => r[k])),
    ),
    {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="newsletter-subscribers.csv"',
        "Cache-Control": "no-store",
      },
    },
  );
}
