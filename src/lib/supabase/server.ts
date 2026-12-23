import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { cache } from "react";
import { SB_KEY, SB_URL } from "@/lib/env";
/** Acts as the signed-in visitor. Row Level Security applies. One client is shared while a page is made. */
export const userDb = cache(async () => {
  const jar = await cookies();
  return createServerClient(SB_URL, SB_KEY, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (all) => {
        try {
          all.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          /* read-only context: proxy.ts refreshes the session */
        }
      },
    },
  });
});
/** Bypasses Row Level Security. Server only. Returns null when the secret key is not configured. */
export function secretDb() {
  const key = process.env.SUPABASE_SECRET_KEY;
  return key && SB_URL ? createClient(SB_URL, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
}
