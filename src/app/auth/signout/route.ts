import { NextResponse, type NextRequest } from "next/server";
import { go } from "@/lib/go";
import { userDb } from "@/lib/supabase/server";
export async function POST(req: NextRequest) {
  await (await userDb()).auth.signOut();
  return NextResponse.redirect(go(req, "/"), 303);
}
