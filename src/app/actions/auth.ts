"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSettings } from "@/lib/data";
import { SITE } from "@/lib/env";
import { allow } from "@/lib/limit";
import { userDb } from "@/lib/supabase/server";
import { passwordSchema, type Result } from "@/lib/validate";
import { z } from "zod";
const safe = (n: unknown) => {
  const s = String(n ?? "");
  return /^\/(?!\/|\\)[\w\-/?=&%.]*$/.test(s) ? s : "/dashboard/";
};
const origin = async () => {
  const h = await headers(),
    o = h.get("origin");
  return o && (o === SITE || process.env.NODE_ENV !== "production" || o.endsWith(".vercel.app")) ? o : SITE;
};
const email = z.email("Enter a valid email address.");
export async function signIn(_: Result | null, f: FormData): Promise<Result> {
  if (!(await allow("login", 12, 900)))
    return { ok: false, message: "Too many attempts. Wait 15 minutes and try again." };
  const db = await userDb();
  const { data, error } = await db.auth.signInWithPassword({
    email: String(f.get("email")).trim(),
    password: String(f.get("password")),
  });
  if (error)
    return {
      ok: false,
      message:
        error.code === "email_not_confirmed"
          ? "Confirm your email first. Check your inbox for our link."
          : "That email and password do not match.",
    };
  const { data: p } = await db.from("profiles").select("status").eq("id", data.user.id).maybeSingle();
  if (p?.status === "suspended") {
    await db.auth.signOut();
    return { ok: false, message: "This account is suspended. Contact us for help." };
  }
  const { data: a } = await db.auth.mfa.getAuthenticatorAssuranceLevel(),
    next = safe(f.get("next"));
  redirect(
    a?.nextLevel === "aal2" && a.currentLevel !== "aal2" ? `/login/verify/?next=${encodeURIComponent(next)}` : next,
  );
}
export async function signUp(_: Result | null, f: FormData): Promise<Result> {
  if (!(await getSettings()).rules.registration_open) return { ok: false, message: "Registration is closed for now." };
  if (!(await allow("register", 6, 3600))) return { ok: false, message: "Too many attempts. Try again in an hour." };
  const e = email.safeParse(String(f.get("email")).trim()),
    p = passwordSchema.safeParse(f.get("password")),
    name = String(f.get("name")).trim().slice(0, 120),
    errors: Record<string, string> = {};
  if (name.length < 2) errors.name = "Enter your name.";
  if (!e.success) errors.email = e.error.issues[0].message;
  if (!p.success) errors.password = p.error.issues[0].message;
  if (Object.keys(errors).length || f.get("company_url")) return { ok: false, errors };
  const { data, error } = await (
    await userDb()
  ).auth.signUp({
    email: e.data!,
    password: p.data!,
    options: {
      data: { full_name: name },
      emailRedirectTo: `${await origin()}/auth/confirm/?next=${encodeURIComponent(safe(f.get("next")))}`,
    },
  });
  if (error)
    return {
      ok: false,
      message:
        error.code === "weak_password" ? "Choose a stronger password." : "We could not create the account. Try again.",
    };
  if (data.session) redirect(safe(f.get("next")));
  return { ok: true, message: "Check your email and open our link to finish. It can take a few minutes." };
}
export async function forgot(_: Result | null, f: FormData): Promise<Result> {
  const e = email.safeParse(String(f.get("email")).trim());
  if (!e.success) return { ok: false, errors: { email: e.error.issues[0].message } };
  if (await allow("forgot", 5, 3600))
    await (
      await userDb()
    ).auth.resetPasswordForEmail(e.data, { redirectTo: `${await origin()}/auth/confirm/?next=/reset-password/` });
  return { ok: true, message: "If that address has an account, we have sent a link to reset the password." };
}
export async function resetPassword(_: Result | null, f: FormData): Promise<Result> {
  const p = passwordSchema.safeParse(f.get("password"));
  if (!p.success) return { ok: false, errors: { password: p.error.issues[0].message } };
  const db = await userDb(),
    {
      data: { user },
    } = await db.auth.getUser();
  if (!user) return { ok: false, message: "This link has expired. Ask for a new one." };
  const { error } = await db.auth.updateUser({ password: p.data });
  // Accounts with two-step sign-in must enter their code before the password can change.
  if (error?.code === "insufficient_aal") redirect("/login/verify/?next=/reset-password/");
  if (error)
    return {
      ok: false,
      message:
        error.code === "same_password"
          ? "Choose a password you have not used here before."
          : "We could not change the password. Ask for a new link.",
    };
  redirect("/dashboard/?notice=password");
}
export async function verifyMfa(_: Result | null, f: FormData): Promise<Result> {
  const db = await userDb(),
    { data } = await db.auth.mfa.listFactors(),
    t = data?.totp[0];
  if (!t) return { ok: false, message: "No authenticator app is set up." };
  if (!(await allow("mfa", 10, 600))) return { ok: false, message: "Too many attempts. Wait 10 minutes." };
  const { error } = await db.auth.mfa.challengeAndVerify({
    factorId: t.id,
    code: String(f.get("code")).replace(/\s/g, ""),
  });
  if (error) return { ok: false, message: "That code did not work. Enter the newest one from your app." };
  redirect(safe(f.get("next")));
}
export async function enrollMfa(): Promise<{ id: string; qr: string; secret: string } | { error: string }> {
  const db = await userDb(),
    { data: l } = await db.auth.mfa.listFactors();
  for (const x of l?.all ?? []) if (x.status === "unverified") await db.auth.mfa.unenroll({ factorId: x.id });
  const { data, error } = await db.auth.mfa.enroll({ factorType: "totp", friendlyName: "Authenticator app" });
  return error ? { error: error.message } : { id: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}
export async function confirmMfa(id: string, code: string): Promise<Result> {
  const { error } = await (await userDb()).auth.mfa.challengeAndVerify({ factorId: id, code: code.replace(/\s/g, "") });
  return error ? { ok: false, message: "That code did not work. Try the newest one." } : { ok: true };
}
export async function removeMfa(): Promise<Result> {
  const db = await userDb(),
    { data } = await db.auth.mfa.listFactors();
  for (const f of data?.totp ?? []) {
    const { error } = await db.auth.mfa.unenroll({ factorId: f.id });
    if (error) return { ok: false, message: error.message };
  }
  return { ok: true };
}
