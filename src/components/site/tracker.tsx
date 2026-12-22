"use client";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { flush, optedOut, track } from "@/lib/track";
/** Records page views once per navigation. A page can describe its subject with <PageEntity>. */
export function Tracker({ ga }: { ga: string }) {
  const path = usePathname();
  useEffect(() => {
    const t = setTimeout(() => {
      const e = document.querySelector<HTMLElement>("[data-entity-id]");
      track("page_view", e ? { entity_type: e.dataset.entityType, entity_id: e.dataset.entityId } : {});
    }, 60);
    return () => clearTimeout(t);
  }, [path]);
  useEffect(() => {
    const h = () => {
      if (document.visibilityState === "hidden") {
        track("ping");
        flush();
      }
    };
    document.addEventListener("visibilitychange", h);
    const c = (ev: MouseEvent) => {
      const a = (ev.target as Element | null)?.closest<HTMLElement>("[data-track]");
      if (a) track(a.dataset.track!, { entity_type: a.dataset.type, entity_id: a.dataset.id, label: a.dataset.label });
    };
    document.addEventListener("click", c);
    const k = setInterval(() => {
      if (document.visibilityState === "visible") track("ping");
    }, 60000);
    return () => {
      document.removeEventListener("visibilitychange", h);
      document.removeEventListener("click", c);
      clearInterval(k);
    };
  }, []);
  const allowGa = useSyncExternalStore(
    () => () => {},
    () => Boolean(ga) && !optedOut(),
    () => false,
  );
  return allowGa ? (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="lazyOnload" />
      <Script
        id="ga"
        strategy="lazyOnload"
      >{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${ga}');`}</Script>
    </>
  ) : null;
}
export const PageEntity = ({ type, id }: { type: string; id: string }) => (
  <span hidden data-entity-type={type} data-entity-id={id} />
);
