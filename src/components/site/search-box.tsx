"use client";
import {
  Building2,
  CalendarDays,
  FerrisWheel,
  FileText,
  GraduationCap,
  House,
  MapPin,
  Search,
  Tag,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
type S = { type: string; label: string; sublabel: string; href: string };
const icons: Record<string, typeof Search> = {
  zip: MapPin,
  category: Tag,
  neighborhood: House,
  attraction: FerrisWheel,
  school: GraduationCap,
  event: CalendarDays,
  guide: FileText,
  business: Building2,
};
export function SearchBox({
  compact,
  autoFocus,
  defaultValue = "",
}: {
  compact?: boolean;
  autoFocus?: boolean;
  defaultValue?: string;
}) {
  const [q, setQ] = useState(defaultValue),
    [items, setItems] = useState<S[]>([]),
    [open, setOpen] = useState(false),
    [i, setI] = useState(-1);
  const id = useId(),
    router = useRouter(),
    box = useRef<HTMLFormElement>(null),
    input = useRef<HTMLInputElement>(null),
    typed = useRef(false);
  // Someone can start typing before the scripts have loaded. Pick up what is already in the box.
  useEffect(() => {
    const f = requestAnimationFrame(() => {
      const v = input.current?.value ?? "";
      if (v && v !== defaultValue) {
        typed.current = true;
        setQ(v);
      }
    });
    return () => cancelAnimationFrame(f);
  }, [defaultValue]);
  useEffect(() => {
    if (!typed.current || q.trim().length < 2) return; // nothing to look up yet
    const ac = new AbortController(),
      t = setTimeout(
        () =>
          fetch(`/api/suggest/?q=${encodeURIComponent(q.trim())}`, { signal: ac.signal })
            .then((r) => (r.ok ? r.json() : []))
            .then((d) => {
              setItems(d);
              setOpen(true);
              setI(-1);
            })
            .catch(() => {}),
        140,
      );
    return () => {
      clearTimeout(t);
      ac.abort();
    };
  }, [q]);
  useEffect(() => {
    const f = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", f);
    return () => document.removeEventListener("click", f);
  }, []);
  const go = (h: string) => {
    setOpen(false);
    router.push(h);
  };
  const show = open && q.trim().length > 1;
  return (
    <form
      ref={box}
      role="search"
      action="/search/"
      className="relative w-full"
      onSubmit={(e) => {
        e.preventDefault();
        if (i >= 0 && items[i]) go(items[i].href);
        else if (q.trim()) go(`/search/?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <label htmlFor={id} className="sr-only">
        Search Katy
      </label>
      <Search
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground ${compact ? "left-3 size-4" : "left-4 size-5"}`}
        aria-hidden
      />
      <input
        id={id}
        name="q"
        ref={input}
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        autoComplete="off"
        role="combobox"
        aria-expanded={show}
        aria-controls={id + "l"}
        aria-autocomplete="list"
        aria-activedescendant={i >= 0 ? `${id}o${i}` : undefined}
        placeholder={compact ? "Search Katy" : "What are you looking for in Katy?"}
        onFocus={() => items.length && setOpen(true)}
        onChange={(e) => {
          typed.current = true;
          setQ(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setI((x) => Math.min(x + 1, items.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setI((x) => Math.max(x - 1, -1));
          } else if (e.key === "Escape") setOpen(false);
        }}
        className={
          compact
            ? "h-11 w-full rounded-full border border-input bg-background pr-4 pl-9 text-sm"
            : "h-14 w-full rounded-xl border-0 bg-white pr-32 pl-12 text-base text-foreground shadow-lg sm:h-16 sm:text-lg"
        }
      />
      {!compact && (
        <button className="btn btn-primary absolute top-1.5 right-1.5 bottom-1.5 px-5 sm:px-7">Search</button>
      )}
      {show && (
        <ul
          id={id + "l"}
          role="listbox"
          className="absolute inset-x-0 top-full z-50 mt-2 max-h-96 overflow-auto rounded-xl border border-border bg-white p-1.5 text-left shadow-xl"
        >
          {items.map((s, k) => {
            const I = icons[s.type] ?? Search;
            return (
              <li
                key={s.href + k}
                id={`${id}o${k}`}
                role="option"
                aria-selected={k === i}
                onMouseDown={(e) => {
                  e.preventDefault();
                  go(s.href);
                }}
                onMouseEnter={() => setI(k)}
                className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 ${k === i ? "bg-muted" : ""}`}
              >
                <I className="size-4 shrink-0 text-teal-dark" aria-hidden />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-navy">{s.label}</span>
                  <span className="block truncate text-xs text-muted-foreground">{s.sublabel}</span>
                </span>
              </li>
            );
          })}
          {!items.length && (
            <li className="px-3 py-3 text-sm text-muted-foreground">
              No quick matches. Press Enter to search everything.
            </li>
          )}
        </ul>
      )}
    </form>
  );
}
