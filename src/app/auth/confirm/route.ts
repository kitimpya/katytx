import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { go } from "@/lib/go";
import { userDb } from "@/lib/supabase/server";
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams,
    raw = p.get("next") ?? "/dashboard/",
    next = /^\/(?!\/|\\)/.test(raw) ? raw : "/dashboard/",
    db = await userDb(),
    code = p.get("code"),
    th = p.get("token_hash"),
    type = p.get("type") as EmailOtpType | null;
  const { error } = code
    ? await db.auth.exchangeCodeForSession(code)
    : th && type
      ? await db.auth.verifyOtp({ token_hash: th, type })
      : { error: true as const };
  return NextResponse.redirect(go(req, error ? "/login/?error=link" : next));
}
