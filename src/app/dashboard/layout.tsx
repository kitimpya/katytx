import type { Metadata } from "next";
import { DashShell } from "@/components/dash/dash-shell";
import { requireUser } from "@/lib/auth";
import { userDb } from "@/lib/supabase/server";
export const metadata: Metadata = {
  title: { default: "My Account", template: "%s | My Account" },
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export default async function L({ children }: { children: React.ReactNode }) {
  const me = await requireUser(),
    db = await userDb(),
    [{ count: unread }, { data: own }] = await Promise.all([
      db.from("notifications").select("*", { count: "exact", head: true }).eq("user_id", me.id).is("read_at", null),
      db.from("business_owners").select("business_id").eq("user_id", me.id),
    ]),
    ids = (own ?? []).map((x) => x.business_id),
    { count: inq } = ids.length
      ? await db
          .from("inquiries")
          .select("*", { count: "exact", head: true })
          .in("business_id", ids)
          .eq("status", "new")
      : { count: 0 };
  return (
    <DashShell
      name={me.name}
      avatar={me.avatar}
      unread={unread ?? 0}
      admin={me.roles.includes("admin")}
      owner={ids.length > 0}
      inquiries={inq ?? 0}
    >
      {children}
    </DashShell>
  );
}
