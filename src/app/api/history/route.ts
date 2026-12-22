import { z } from "zod";
import { userDb } from "@/lib/supabase/server";
const B = z.object({ type: z.enum(["business", "restaurant", "attraction", "event"]), id: z.uuid() });
export async function POST(req: Request) {
  const db = await userDb(),
    {
      data: { user },
    } = await db.auth.getUser();
  if (!user) return new Response(null, { status: 401 });
  const p = B.safeParse(await req.json().catch(() => null));
  if (!p.success) return new Response(null, { status: 400 });
  await db
    .from("visitor_history")
    .upsert({ user_id: user.id, item_type: p.data.type, item_id: p.data.id, viewed_at: new Date().toISOString() });
  return new Response(null, { status: 204 });
}
