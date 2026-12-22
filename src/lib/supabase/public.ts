import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SB_KEY, SB_URL } from "@/lib/env";
/** Anonymous read-only client for cached public pages. Row Level Security limits it to published content. */
export const publicDb = () =>
  createClient(SB_URL || "http://localhost", SB_KEY || "missing", {
    auth: { persistSession: false, autoRefreshToken: false },
  });
