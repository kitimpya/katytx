import { NextResponse, type NextRequest } from "next/server";
import { userDb } from "@/lib/supabase/server";
export async function POST(req: NextRequest) {
  await (await userDb()).auth.signOut();
  return NextResponse.redirect(new URL("/", req.url), 303);
}
