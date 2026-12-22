import { getEvents } from "@/lib/data";
import { SITE } from "@/lib/env";
const esc = (s: string) => s.replace(/[\\;,]/g, (c) => "\\" + c).replace(/\r?\n/g, "\\n"),
  z = (d: string) => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, "");
export async function GET(req: Request) {
  const e = (await getEvents()).find((x) => x.slug === new URL(req.url).searchParams.get("event"));
  if (!e) return new Response("Event not found", { status: 404 });
  const b = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Explore Katy TX//Events//EN",
    ...e.event_occurrences
      .filter((o) => !o.cancelled)
      .flatMap((o) => [
        "BEGIN:VEVENT",
        `UID:${o.id}@explorekatytx.com`,
        `DTSTAMP:${z(new Date().toISOString())}`,
        `DTSTART:${z(o.starts_at)}`,
        ...(o.ends_at ? [`DTEND:${z(o.ends_at)}`] : []),
        `SUMMARY:${esc(e.title)}`,
        `LOCATION:${esc([e.venue, e.address, "Katy, TX", e.zip_code].filter(Boolean).join(", "))}`,
        `URL:${SITE}/events/${e.slug}/`,
        "END:VEVENT",
      ]),
    "END:VCALENDAR",
  ].join("\r\n");
  return new Response(b, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${e.slug}.ics"`,
    },
  });
}
