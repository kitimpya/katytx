"use client";
import { ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import type { LivePhoto } from "@/lib/google-places";
const EVENT = "google-photo";
/** Set when the server says Google is not connected, so it is asked only once per visit. */
let off = false;
/** Shows a photo straight from Google Maps with its credit. Nothing is stored. Takes no room when there is none. */
export function GooglePhoto({ id, name }: { id: string; name: string }) {
  const [p, setP] = useState<LivePhoto | null>(null);
  useEffect(() => {
    if (off) return;
    const c = new AbortController();
    fetch(`/api/place-photo/?id=${id}`, { signal: c.signal })
      .then((r) => {
        if (r.headers.has("x-photos-off")) off = true;
        return r.status === 200 ? r.json() : null;
      })
      .then((d: LivePhoto | null) => {
        if (!d) return;
        window.dispatchEvent(new CustomEvent(EVENT, { detail: d.map }));
        setP(d);
      })
      .catch(() => {});
    return () => c.abort();
  }, [id]);
  if (!p) return null;
  return (
    <figure className="mb-8">
      <div className="aspect-[2/1] overflow-hidden rounded-xl bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.src} alt={`${name}, photo from Google Maps`} className="size-full object-cover" />
      </div>
      <figcaption className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        {p.avatar && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.avatar} alt="" className="size-5 rounded-full" />
        )}
        {p.author &&
          (p.authorUrl ? (
            <a href={p.authorUrl} target="_blank" rel="noopener nofollow" className="underline">
              {p.author}
            </a>
          ) : (
            <span>{p.author}</span>
          ))}
        <a
          href={p.link}
          target="_blank"
          rel="noopener nofollow"
          className="inline-flex items-center gap-1 underline"
          translate="no"
        >
          Google Maps
          <ExternalLink className="size-3" aria-hidden />
        </a>
      </figcaption>
    </figure>
  );
}
/** Google content may not sit next to another company's map, so our map makes way for Google's. */
export function MapSlot({ name, children }: { name: string; children: React.ReactNode }) {
  const [map, setMap] = useState<string | null>(null);
  useEffect(() => {
    const f = (e: Event) => setMap((e as CustomEvent<string>).detail);
    window.addEventListener(EVENT, f);
    return () => window.removeEventListener(EVENT, f);
  }, []);
  if (map === null) return children;
  return map ? (
    <iframe
      src={map}
      title={`Google map of ${name}`}
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      allowFullScreen
      className="mt-4 h-[340px] w-full rounded-xl border-0"
    />
  ) : (
    <p className="mt-3">Use Get directions at the top of this page to open the map.</p>
  );
}
