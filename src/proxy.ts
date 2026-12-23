import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SB_KEY, SB_URL } from "@/lib/env";
import { go } from "@/lib/go";
/** Refreshes the sign-in session on private routes only, so public pages stay static. Pages and actions check permissions again. */
export async function proxy(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const url = SB_URL,
    key = SB_KEY;
  if (!url || !key) return res;
  const db = createServerClient(url, key, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (all) => {
        all.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        all.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  // Checks the token's signature here and renews it when it is old. Pages confirm the session with the database.
  const { data } = await db.auth.getClaims();
  if (!data && !req.nextUrl.pathname.startsWith("/api"))
    return NextResponse.redirect(go(req, `/login/?next=${encodeURIComponent(req.nextUrl.pathname)}`));
  res.headers.set("Cache-Control", "private, no-store");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}
export const config = { matcher: ["/admin/:path*", "/dashboard/:path*", "/api/admin/:path*"] };
