"use client";
import { Heart, Share2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSignedIn } from "@/lib/session-hint";
import { track } from "@/lib/track";
let favs: Promise<Set<string>> | null = null;
const loadFavs = () =>
  (favs ??= fetch("/api/favorites/")
    .then((r) => (r.ok ? r.json() : []))
    .then((x: string[]) => new Set(x))
    .catch(() => new Set<string>()));
export function FavoriteButton({
  type,
  id,
  name,
  compact,
}: {
  type: string;
  id: string;
  name: string;
  compact?: boolean;
}) {
  const signed = useSignedIn(),
    [on, setOn] = useState(false),
    [busy, setBusy] = useState(false),
    touched = useRef(false),
    router = useRouter();
  useEffect(() => {
    // A quick tap counts, even when the saved list arrives after it.
    if (signed) loadFavs().then((s) => touched.current || setOn(s.has(id)));
  }, [signed, id]);
  const toggle = async () => {
    if (!signed) return router.push(`/login/?next=${encodeURIComponent(location.pathname)}`);
    touched.current = true;
    setBusy(true);
    const want = !on;
    setOn(want);
    const r = await fetch("/api/favorites/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, id, on: want }),
    }).catch(() => null);
    if (!r?.ok) setOn(!want);
    else {
      (await loadFavs())[want ? "add" : "delete"](id);
      if (want) track("favorite_click", { entity_type: type, entity_id: id });
    }
    setBusy(false);
  };
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={on}
      aria-label={`${on ? "Remove" : "Save"} ${name}`}
      className={
        compact
          ? "absolute top-1.5 right-1.5 z-10 grid size-11 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-[#B3261E]"
          : "btn btn-outline"
      }
    >
      <Heart className={`size-5 ${on ? "fill-[#D13B32] text-[#D13B32]" : ""}`} aria-hidden />
      {!compact && (on ? "Saved" : "Save")}
    </button>
  );
}
export function ShareButton({ title, id, type = "business" }: { title: string; id?: string; type?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-outline"
      onClick={async () => {
        track("share_click", { entity_id: id, entity_type: type });
        const url = location.href;
        try {
          if (navigator.share) await navigator.share({ title, url });
          else {
            await navigator.clipboard.writeText(url);
            setDone(true);
            setTimeout(() => setDone(false), 2000);
          }
        } catch {
          /* closed by the visitor */
        }
      }}
    >
      <Share2 className="size-5" aria-hidden />
      {done ? "Link copied" : "Share"}
    </button>
  );
}
export function RecordView({ type, id }: { type: string; id: string }) {
  const s = useSignedIn();
  useEffect(() => {
    if (s)
      fetch("/api/history/", {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, id }),
      }).catch(() => {});
  }, [s, type, id]);
  return null;
}
