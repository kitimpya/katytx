"use client";
import { Languages } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { setLang, useLang } from "@/lib/lang";
import { translate, type Words } from "@/lib/translate";
/** Switches between English and Spanish. Shown in the header and the footer. */
export function LangSwitch({ footer }: { footer?: boolean }) {
  const lang = useLang(),
    next = lang === "es" ? "en" : "es";
  return (
    <button
      type="button"
      translate="no"
      lang={next}
      aria-label={footer ? undefined : next === "es" ? "ES, ver en español" : "EN, view in English"}
      onClick={() => {
        setLang(next);
        // English is the original page, so load it again.
        if (next === "en") {
          const u = new URL(window.location.href);
          u.searchParams.delete("lang");
          window.history.replaceState(null, "", u);
          window.location.reload();
        }
      }}
      className={
        footer
          ? "inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#55555C] px-4 text-sm font-semibold text-white hover:bg-[#2C2C31]"
          : "btn px-2.5 text-navy hover:bg-muted sm:px-3"
      }
    >
      <Languages className="size-5" aria-hidden />
      {footer ? (
        <span>{next === "es" ? "Ver en español" : "View in English"}</span>
      ) : (
        <>
          <span className="sm:hidden">{next.toUpperCase()}</span>
          <span className="hidden sm:inline">{next === "es" ? "Español" : "English"}</span>
        </>
      )}
    </button>
  );
}
let words: Promise<Words> | null = null;
const load = () =>
  (words ??= fetch("/i18n/es.json")
    .then((r) => (r.ok ? (r.json() as Promise<Words>) : {}))
    .catch(() => {
      words = null;
      return {};
    }));
const ATTRS = ["placeholder", "aria-label", "title", "alt"],
  SKIP = "script,style,code,textarea,[translate=no],[contenteditable=true],.maplibregl-canvas-container";
/** Puts the page into Spanish when the visitor asks for it. Names, addresses and reviews stay as written. */
export function Translator() {
  const lang = useLang(),
    path = usePathname();
  useEffect(() => {
    if (lang !== "es") return;
    let stop = false,
      watch: MutationObserver | undefined;
    void load().then((w) => {
      if (stop) return;
      document.documentElement.lang = "es-US";
      const text = (n: Text) => {
          if (n.parentElement?.closest(SKIP)) return;
          const t = translate(n.data, w);
          if (t !== null && t !== n.data) n.data = t;
        },
        attrs = (e: Element) => {
          if (e.closest(SKIP)) return;
          for (const a of ATTRS) {
            const v = e.getAttribute(a),
              t = v && translate(v, w);
            if (t && t !== v) e.setAttribute(a, t);
          }
        },
        walk = (root: Node) => {
          if (root instanceof Text) return text(root);
          if (!(root instanceof Element) || root.closest(SKIP)) return;
          attrs(root);
          // Automatic links cut a sentence into parts. The word list has whole sentences, so join them again.
          root.querySelectorAll("a[data-auto]").forEach((a) => {
            const p = a.parentNode;
            a.replaceWith(a.textContent ?? "");
            p?.normalize();
          });
          root.querySelectorAll(ATTRS.map((a) => `[${a}]`).join()).forEach(attrs);
          const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
          for (let n = it.nextNode(); n; n = it.nextNode()) text(n as Text);
        };
      walk(document.body);
      const title = translate(document.title, w);
      if (title) document.title = title;
      watch = new MutationObserver((list) => {
        for (const m of list) {
          if (m.type === "characterData") text(m.target as Text);
          else if (m.type === "attributes") attrs(m.target as Element);
          else m.addedNodes.forEach(walk);
        }
      });
      watch.observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ATTRS,
      });
    });
    return () => {
      stop = true;
      watch?.disconnect();
    };
  }, [lang, path]);
  return null;
}
