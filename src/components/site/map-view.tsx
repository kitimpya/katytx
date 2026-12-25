"use client";
import dynamic from "next/dynamic";
import { MapPinned } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { MapProps } from "./map-canvas";

const Wait = () => (
  <div className="grid h-full place-items-center bg-[#EFEBE2] text-sm text-muted-foreground">Loading map…</div>
);
const Canvas = dynamic(() => import("./map-canvas"), { ssr: false, loading: Wait });

/** The first touch, scroll, key press or pointer move on the page. Shared by every map. */
let started = false;
const EVENTS = ["pointermove", "pointerdown", "touchstart", "scroll", "keydown", "wheel"] as const;
function onFirstUse(run: () => void) {
  if (started) {
    run();
    return () => {};
  }
  const go = () => {
    started = true;
    stop();
    run();
  };
  const stop = () => EVENTS.forEach((e) => window.removeEventListener(e, go));
  EVENTS.forEach((e) => window.addEventListener(e, go, { passive: true }));
  return stop;
}

/** The map library is large, so it loads only when the visitor starts using the page and the map is near the screen. "now" is for a map that the visitor has just asked for. */
export function MapView({
  className = "h-[420px]",
  now = false,
  ...props
}: MapProps & { className?: string; now?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(now);
  useEffect(() => {
    let observer: IntersectionObserver | undefined;
    const stop = onFirstUse(() => {
      observer = new IntersectionObserver(
        ([e]) => {
          if (e.isIntersecting) {
            setOn(true);
            observer?.disconnect();
          }
        },
        { rootMargin: "200px" },
      );
      if (box.current) observer.observe(box.current);
    });
    return () => {
      stop();
      observer?.disconnect();
    };
  }, []);
  return (
    <div ref={box} className={`panel overflow-hidden ${className}`}>
      {on ? (
        <Canvas {...props} />
      ) : (
        <button
          type="button"
          onClick={() => setOn(true)}
          className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#EFEBE2] font-semibold text-navy"
        >
          <MapPinned className="size-8 text-teal-dark" aria-hidden />
          Show map
        </button>
      )}
    </div>
  );
}
