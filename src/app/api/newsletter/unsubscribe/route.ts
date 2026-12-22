import { unsubscribe } from "@/app/actions/newsletter";
/** One-click unsubscribe used by Gmail, Yahoo and Apple Mail. People who open the link get the normal page. */
export async function POST(req: Request) {
  await unsubscribe(new URL(req.url).searchParams.get("t") ?? "");
  return new Response("Unsubscribed");
}
export function GET(req: Request) {
  const t = new URL(req.url).searchParams.get("t") ?? "";
  return Response.redirect(new URL(`/newsletter/unsubscribe/?t=${encodeURIComponent(t)}`, req.url), 302);
}
