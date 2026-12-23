import "server-only";
import type { User } from "@supabase/supabase-js";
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
  /** Unread notifications, businesses owned and new customer messages, for the dashboard menus. */
  unread: number;
  owns: number;
  inquiries: number;
};
/** Figures for the administrator menu and start page. */
export const adminOverview = cache(
  async () => ((await (await userDb()).rpc("admin_overview")).data ?? {}) as Record<string, number>,
);
async function slowSession(db: Awaited<ReturnType<typeof userDb>>, user: User) {
  const n = { count: "exact", head: true } as const,
    [{ data: p }, { data: r }, unread, owns, inq] = await Promise.all([
      db.from("profiles").select("full_name,avatar_url,status,notification_prefs").eq("id", user.id).maybeSingle(),
      db.from("user_roles").select("role").eq("user_id", user.id),
      db.from("notifications").select("id", n).eq("user_id", user.id).is("read_at", null),
      db.from("business_owners").select("business_id", n).eq("user_id", user.id),
      db
        .from("inquiries")
        .select("id,businesses!inner(business_owners!inner(user_id))", n)
        .eq("businesses.business_owners.user_id", user.id)
        .eq("status", "new"),
    ]);
  return {
    name: p?.full_name,
    email: user.email,
    avatar: p?.avatar_url,
    status: p?.status,
    prefs: p?.notification_prefs,
    roles: r?.map((x) => x.role),
    mfa: Boolean(user.factors?.some((f) => f.status === "verified")),
    unread: unread.count,
    owns: owns.count,
    inquiries: inq.count,
  };
}
/**
 * Who signed in with a password, even when the two-step code is still missing. Only for this file.
 * The signature of the sign-in token is checked here, and one database call confirms the session is still open.
 */
const getSession = cache(async (): Promise<Me | null> => {
  const db = await userDb(),
    { data } = await db.auth.getClaims(),
    c = data?.claims;
  if (!c?.sub) return null;
  let { data: s, error } = await db.rpc("my_session");
  // PGRST202: the database has not had the "session_badges" update yet.
  if (error?.code === "PGRST202") {
    const {
        data: { user },
      } = await db.auth.getUser(),
      old = user && (await slowSession(db, user));
    [s, error] = [old, null];
  }
  // PGRST3xx: the token has expired or was refused.
  if (error && !error.code?.startsWith("PGRST3")) throw new Error(error.message);
  if (!s) return null;
  return {
    id: c.sub,
    email: s.email ?? "",
    name: s.name || s.email?.split("@")[0] || "Member",
    avatar: s.avatar ?? null,
    roles: s.roles ?? [],
    status: s.status ?? "active",
    prefs: s.prefs ?? {},
    aal: String(c.aal ?? "aal1"),
    mfa: Boolean(s.mfa),
    unread: s.unread ?? 0,
    owns: s.owns ?? 0,
    inquiries: s.inquiries ?? 0,
  };
});
/** The signed-in person, or null. Someone who still has to enter the two-step code counts as signed out. */
export async function getMe(): Promise<Me | null> {
  const me = await getSession();
  return me && (!me.mfa || me.aal === "aal2") ? me : null;
}
export async function requireUser(next = "/dashboard/") {
  const me = await getSession();
  if (!me) redirect(`/login/?next=${encodeURIComponent(next)}`);
  if (me.status === "suspended") redirect("/login/?error=suspended");
  if (me.mfa && me.aal !== "aal2") redirect(`/login/verify/?next=${encodeURIComponent(next)}`);
  return me;
}
export async function requireAdmin(next = "/admin/") {
  const me = await requireUser(next);
  if (!me.roles.includes("admin")) redirect("/dashboard/?error=admin");
  return me;
}
