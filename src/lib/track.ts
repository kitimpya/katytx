"use client";
/** First-party, privacy-conscious usage events. Nothing is sent when the browser asks not to be tracked. */
type Ev = { type: string; path?: string; entity_type?: string; entity_id?: string; label?: string };
const queue: Ev[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
export const optedOut = () => {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean };
  return n.globalPrivacyControl === true || n.doNotTrack === "1";
};
const uid = () =>
  crypto.randomUUID?.() ??
  "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16),
  );
function ids() {
  try {
    let visitor = localStorage.getItem("ekt_v");
    const isNew = !visitor;
    if (!visitor) localStorage.setItem("ekt_v", (visitor = uid()));
    const raw = JSON.parse(sessionStorage.getItem("ekt_s") || "null"),
      now = Date.now();
    const s = raw && now - raw.t < 18e5 ? { ...raw, t: now } : { id: uid(), t: now, n: isNew, r: document.referrer };
    sessionStorage.setItem("ekt_s", JSON.stringify(s));
    return { visitor, session: s.id as string, is_new: s.n as boolean, referrer: s.r as string };
  } catch {
    return null;
  }
}
export const sessionId = () => (typeof window === "undefined" || optedOut() ? null : (ids()?.session ?? null));
export function flush() {
  if (!queue.length) return;
  const i = ids();
  if (!i) return;
  const body = JSON.stringify({
    ...i,
    screen: `${screen.width}x${screen.height}`,
    path: location.pathname,
    query: location.search.slice(0, 300),
    events: queue.splice(0, 20),
  });
  if (!navigator.sendBeacon?.("/api/track/", new Blob([body], { type: "application/json" })))
    fetch("/api/track/", {
      method: "POST",
      body,
      keepalive: true,
      headers: { "Content-Type": "application/json" },
    }).catch(() => {});
}
export function track(type: string, o: Omit<Ev, "type"> = {}) {
  if (typeof window === "undefined" || optedOut()) return;
  queue.push({ type, path: location.pathname, ...o });
  clearTimeout(timer);
  timer = setTimeout(flush, 400);
  const w = window as unknown as { gtag?: (...a: unknown[]) => void };
  if (type !== "page_view" && type !== "ping") w.gtag?.("event", type, { item_id: o.entity_id, item_label: o.label });
}
