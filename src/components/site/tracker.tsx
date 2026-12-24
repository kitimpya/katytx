"use client";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { flush, optedOut, track } from "@/lib/track";
/** Records page views once per navigation. A page can describe its subject with <PageEntity>. */
/** Google counts visits on the real website only, not on test copies. */
const REAL = /(^|\.)explorekatytx\.com$/;
export function Tracker({ ga, gtm }: { ga: string; gtm: string }) {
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
    () => !optedOut() && REAL.test(location.hostname),
    () => false,
  );
  if (allowGa && gtm)
    return (
      <Script
        id="gtm"
        strategy="afterInteractive"
      >{`window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments);};gtag('js',new Date());dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});${JSON.stringify(gtm.split(","))}.forEach(function(id){var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id='+id;document.head.appendChild(s);});`}</Script>
    );
  return allowGa && ga ? (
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
