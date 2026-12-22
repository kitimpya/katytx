import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { userDb } from "@/lib/supabase/server";
export type Me = {
  id: string;
  email: string;
  name: string;
  avatar: string | null;
  roles: string[];
  status: string;
  prefs: Record<string, boolean>;
  aal: string;
  mfa: boolean;
};
export const getMe = cache(async (): Promise<Me | null> => {
  const db = await userDb();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return null;
  const [{ data: p }, { data: r }, { data: a }] = await Promise.all([
    db.from("profiles").select("full_name,avatar_url,status,notification_prefs").eq("id", user.id).maybeSingle(),
    db.from("user_roles").select("role").eq("user_id", user.id),
    db.auth.mfa.getAuthenticatorAssuranceLevel(),
  ]);
  return {
    id: user.id,
    email: user.email ?? "",
    name: p?.full_name || user.email?.split("@")[0] || "Member",
    avatar: p?.avatar_url ?? null,
    roles: (r ?? []).map((x) => x.role),
    status: p?.status ?? "active",
    prefs: p?.notification_prefs ?? {},
    aal: a?.currentLevel ?? "aal1",
    mfa: a?.nextLevel === "aal2",
  };
});
export async function requireUser(next = "/dashboard/") {
  const me = await getMe();
  if (!me) redirect(`/login/?next=${encodeURIComponent(next)}`);
  if (me.status === "suspended") redirect("/login/?error=suspended");
  return me;
}
export async function requireAdmin(next = "/admin/") {
  const me = await requireUser(next);
  if (!me.roles.includes("admin")) redirect("/dashboard/?error=admin");
  if (me.mfa && me.aal !== "aal2") redirect(`/login/verify/?next=${encodeURIComponent(next)}`);
  return me;
}
