"use client";
import { ArrowLeft, Check, Clock, Eye, Globe, MapPin, Phone, Plus, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { submitBusiness } from "@/app/actions/public";
import { host } from "@/lib/format";
import { ROLES, WEEK, type DayHours, type ListingType } from "@/lib/listing-types";
import { useSignedIn } from "@/lib/session-hint";
import { track } from "@/lib/track";
import type { Result } from "@/lib/validate";
import { Icon } from "./icon";
type Draft = {
  start: number;
  name: string;
  category: string;
  more: string[];
  opening_status: string;
  summary: string;
  description: string;
  address: string;
  city: string;
  zip_code: string;
  phone: string;
  email: string;
  website: string;
  facebook: string;
  instagram: string;
  services: string[];
  has_hours: boolean;
  hours: DayHours[];
  role: string;
  person: string;
};
const blank = (): Draft => ({
  start: Date.now(),
  name: "",
  category: "",
  more: [],
  opening_status: "open",
  summary: "",
  description: "",
  address: "",
  city: "Katy",
  zip_code: "",
  phone: "",
  email: "",
  website: "",
  facebook: "",
  instagram: "",
  services: [],
  has_hours: false,
  hours: WEEK.map(([day]) => ({ day, opens: "09:00", closes: "17:00", is_closed: day === 0 })),
  role: "",
  person: "",
});
const read = (key: string): Draft | null => {
  try {
    const d = JSON.parse(localStorage.getItem(key) ?? "null");
    return d && typeof d.name === "string" ? { ...blank(), ...d } : null;
  } catch {
    return null;
  }
};
const time = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
const allDay = (h: DayHours) => h.opens === "00:00" && h.closes === "23:59";
const STATUS = [
  ["open", "Open"],
  ["newly_opened", "Opened in the last 6 months"],
  ["coming_soon", "Opening soon"],
];
const STEPS = ["Your details", "Preview", "We review"];
/** Three steps: details, preview, sent. The draft stays in this browser until it is sent. */
export function ListingForm({ type, cats }: { type: ListingType; cats: { id: string; name: string }[] }) {
  const key = `ekt-listing-${type.k}`,
    path = `/add-business/${type.k}/`,
    signed = useSignedIn(),
    [d, setD] = useState<Draft>(blank),
    [step, setStep] = useState(0),
    [err, setErr] = useState<Record<string, string>>({}),
    [res, setRes] = useState<Result | null>(null),
    [agree, setAgree] = useState(false),
    [busy, setBusy] = useState(false),
    [saved, setSaved] = useState(false),
    [own, setOwn] = useState(""),
    [trap, setTrap] = useState(""),
    loaded = useRef(false),
    top = useRef<HTMLDivElement>(null);
  // Bring back a draft, also after signing in.
  useEffect(() => {
    const f = requestAnimationFrame(() => {
      const old = read(key);
      loaded.current = true;
      if (!old) return;
      // Keep anything typed before the scripts were ready.
      const typed = top.current?.querySelector<HTMLInputElement>("#l-name")?.value;
      setD({ ...old, name: typed || old.name });
      setSaved(true);
      if (new URLSearchParams(window.location.search).get("step") === "preview" && old.name) setStep(1);
    });
    return () => cancelAnimationFrame(f);
  }, [key]);
  useEffect(() => {
    if (!loaded.current || step === 2 || !d.name) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify(d));
        setSaved(true);
      } catch {}
    }, 500);
    return () => clearTimeout(t);
  }, [d, key, step]);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
      setD((o) => ({ ...o, [k]: v }));
      if (err[k]) setErr(({ [k]: _, ...e }) => e);
    },
    flip = (k: "services" | "more", v: string) =>
      set(k, d[k].includes(v) ? d[k].filter((x) => x !== v) : [...d[k], v].slice(0, k === "more" ? 4 : 24)),
    to = (n: number) => {
      setStep(n);
      requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start" }));
    },
    show = (e: Record<string, string>) => {
      setErr(e);
      requestAnimationFrame(() => document.getElementById(`l-${Object.keys(e)[0]}`)?.focus());
    },
    preview = () => {
      const e: Record<string, string> = {},
        digits = d.phone.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
      if (d.name.trim().length < 2) e.name = "Enter the business name.";
      if (!d.category) e.category = "Choose a category.";
      if (!d.role) e.role = "Choose one.";
      if (d.role && d.role !== ROLES[3] && d.person.trim().length < 2) e.person = "Enter your name.";
      if (d.address.trim().length < 2) e.address = "Enter the street address.";
      if (d.city.trim().length < 2) e.city = "Enter a city.";
      if (!/^\d{5}$/.test(d.zip_code.trim())) e.zip_code = "Enter a 5-digit ZIP code.";
      if (d.phone && digits.length !== 10) e.phone = "Enter a 10-digit US phone number.";
      if (d.email && !/^\S+@\S+\.\S+$/.test(d.email)) e.email = "Enter a valid email address.";
      if (d.has_hours && d.hours.some((h) => !h.is_closed && (!h.opens || !h.closes)))
        e.hours = "Fill in both times, or mark the day closed.";
      if (Object.keys(e).length) return show(e);
      setErr({});
      setRes(null);
      to(1);
    },
    send = async (confirmed = false) => {
      setBusy(true);
      const { start, has_hours, hours, ...v } = d,
        r = await submitBusiness({
          ...v,
          hours: has_hours ? hours : [],
          company_url: trap,
          elapsed: Date.now() - start,
          confirmed,
        }).catch((): Result => ({ ok: false, message: "The connection dropped. Check your internet and try again." }));
      setBusy(false);
      setRes(r);
      if (r.ok) {
        track("contact_submit", { label: "add-business" });
        try {
          localStorage.removeItem(key);
        } catch {}
        to(2);
      } else if (r.errors) {
        to(0);
        show(r.errors);
      }
    };
  const wrap = (
      k: keyof Draft,
      label: string,
      input: React.ReactNode,
      o: { need?: boolean; hint?: string; half?: boolean } = {},
    ) => (
      <div className={o.half ? "" : "sm:col-span-2"}>
        <label htmlFor={`l-${k}`} className="text-sm font-semibold text-navy">
          {label}
          {!o.need && <span className="font-normal text-muted-foreground"> (optional)</span>}
        </label>
        <div className="mt-1">{input}</div>
        {err[k] ? (
          <p id={`l-${k}-e`} className="mt-1 text-sm font-medium text-[#B3261E]">
            {err[k]}
          </p>
        ) : (
          o.hint && <p className="mt-1 text-sm text-muted-foreground">{o.hint}</p>
        )}
      </div>
    ),
    base = (k: keyof Draft) => ({
      id: `l-${k}`,
      className: "field",
      "aria-invalid": Boolean(err[k]),
      "aria-describedby": err[k] ? `l-${k}-e` : undefined,
    }),
    text = (
      k: "name" | "address" | "city" | "zip_code" | "phone" | "email" | "website" | "facebook" | "instagram" | "person",
      label: string,
      o: { need?: boolean; hint?: string; half?: boolean; type?: string; ph?: string; auto?: string } = {},
    ) =>
      wrap(
        k,
        label,
        <input
          {...base(k)}
          type={o.type ?? "text"}
          placeholder={o.ph}
          autoComplete={o.auto}
          inputMode={k === "zip_code" ? "numeric" : undefined}
          value={d[k]}
          onChange={(e) => set(k, e.target.value)}
        />,
        o,
      ),
    main = cats.find((c) => c.id === d.category),
    card = "panel p-5 sm:p-7";
  return (
    <div ref={top} className="scroll-mt-32">
      <ol className="mt-7 grid grid-cols-3 gap-2 sm:gap-3">
        {STEPS.map((t, i) => (
          <li
            key={t}
            aria-current={i === step ? "step" : undefined}
            className={`flex flex-col items-start gap-2 rounded-xl border bg-white p-3 text-sm font-semibold sm:flex-row sm:items-center sm:gap-3 sm:p-4 sm:text-base ${i === step ? "border-2 border-primary text-navy" : "border-border text-muted-foreground"}`}
          >
            <span
              className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold ${i <= step ? "bg-primary text-white" : "bg-muted text-navy"}`}
            >
              {i < step ? <Check className="size-4" aria-hidden /> : i + 1}
            </span>
            {t}
          </li>
        ))}
      </ol>
      {step === 0 && (
        <form
          noValidate
          className="mt-5 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            preview();
          }}
        >
          <section className={card} aria-labelledby="s1">
            <h2 id="s1" className="text-xl font-extrabold">
              Basics
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {text("name", "Business name", { need: true, auto: "organization" })}
              {wrap(
                "category",
                "Main category",
                <select {...base("category")} value={d.category} onChange={(e) => set("category", e.target.value)}>
                  <option value="">Choose one</option>
                  {cats.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>,
                { need: true, half: true },
              )}
              {wrap(
                "opening_status",
                "Status",
                <select
                  {...base("opening_status")}
                  value={d.opening_status}
                  onChange={(e) => set("opening_status", e.target.value)}
                >
                  {STATUS.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>,
                { need: true, half: true },
              )}
              {d.category && cats.length > 1 && (
                <fieldset className="sm:col-span-2">
                  <legend className="text-sm font-semibold text-navy">
                    Other categories that fit <span className="font-normal text-muted-foreground">(up to 4)</span>
                  </legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {cats
                      .filter((c) => c.id !== d.category)
                      .map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          className="chip"
                          aria-pressed={d.more.includes(c.id)}
                          disabled={!d.more.includes(c.id) && d.more.length >= 4}
                          onClick={() => flip("more", c.id)}
                        >
                          {c.name}
                        </button>
                      ))}
                  </div>
                </fieldset>
              )}
              {wrap(
                "summary",
                "One line about the business",
                <input
                  {...base("summary")}
                  maxLength={160}
                  placeholder={`For example: ${type.sample}`}
                  value={d.summary}
                  onChange={(e) => set("summary", e.target.value)}
                />,
                { hint: "Shown under your name in lists." },
              )}
              {wrap(
                "description",
                "About the business",
                <textarea
                  {...base("description")}
                  rows={5}
                  maxLength={3000}
                  value={d.description}
                  onChange={(e) => set("description", e.target.value)}
                />,
                { hint: "What you offer and what makes you different." },
              )}
              {wrap(
                "role",
                "How are you connected to it?",
                <select {...base("role")} value={d.role} onChange={(e) => set("role", e.target.value)}>
                  <option value="">Choose one</option>
                  {ROLES.map((x) => (
                    <option key={x} value={x}>
                      {x}
                    </option>
                  ))}
                </select>,
                { need: true, half: true, hint: "Only we see this." },
              )}
              {d.role &&
                d.role !== ROLES[3] &&
                text("person", "Your name", { need: true, half: true, auto: "name", hint: "Only we see this." })}
            </div>
          </section>
          <section className={card} aria-labelledby="s2">
            <h2 id="s2" className="text-xl font-extrabold">
              Location and contact
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {text("address", "Street address", {
                need: true,
                auto: "street-address",
                ph: "Number, street and suite",
              })}
              {text("city", "City", { need: true, half: true })}
              {text("zip_code", "ZIP code", { need: true, half: true, auto: "postal-code" })}
              {text("phone", "Phone", { half: true, type: "tel", auto: "tel" })}
              {text("email", "Public email", { half: true, type: "email" })}
              {text("website", "Website", { type: "url", ph: "https://" })}
              {text("facebook", "Facebook page", { half: true, type: "url", ph: "https://facebook.com/" })}
              {text("instagram", "Instagram page", { half: true, type: "url", ph: "https://instagram.com/" })}
            </div>
          </section>
          <section className={card} aria-labelledby="s3">
            <h2 id="s3" className="text-xl font-extrabold">
              Services
            </h2>
            <p className="mt-1 text-muted-foreground">Tap what you offer, or add your own.</p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {[...type.services, ...d.services.filter((x) => !type.services.includes(x))].map((x) => (
                <button
                  key={x}
                  type="button"
                  className="chip"
                  aria-pressed={d.services.includes(x)}
                  onClick={() => flip("services", x)}
                >
                  {d.services.includes(x) && <Check className="size-4" aria-hidden />}
                  {x}
                </button>
              ))}
              <span className="flex gap-2">
                <input
                  aria-label="Add your own service"
                  placeholder="Add your own"
                  maxLength={80}
                  className="field !h-10 !w-44"
                  value={own}
                  onChange={(e) => setOwn(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    e.preventDefault();
                    if (own.trim() && !d.services.includes(own.trim())) flip("services", own.trim());
                    setOwn("");
                  }}
                />
                <button
                  type="button"
                  className="btn btn-outline !min-h-10 !px-3"
                  aria-label="Add service"
                  onClick={() => {
                    if (own.trim() && !d.services.includes(own.trim())) flip("services", own.trim());
                    setOwn("");
                  }}
                >
                  <Plus className="size-4" aria-hidden />
                </button>
              </span>
            </div>
          </section>
          <section className={card} aria-labelledby="s4">
            <h2 id="s4" className="text-xl font-extrabold">
              Opening hours
            </h2>
            <label className="mt-3 flex min-h-11 items-center gap-2.5 font-medium">
              <input
                type="checkbox"
                className="size-5 accent-[#CF1820]"
                checked={d.has_hours}
                onChange={(e) => set("has_hours", e.target.checked)}
              />
              Add opening hours now
            </label>
            {d.has_hours && (
              <>
                <div className="mt-2 divide-y divide-border" id="l-hours" tabIndex={-1}>
                  {WEEK.map(([day, l], i) => {
                    const h = d.hours[i],
                      ch = (y: Partial<DayHours>) =>
                        set(
                          "hours",
                          d.hours.map((z, j) => (j === i ? { ...z, ...y } : z)),
                        );
                    return (
                      <div key={day} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5">
                        <span className="w-10 font-semibold text-navy">{l}</span>
                        <label className="flex min-h-11 items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            className="size-5 accent-[#CF1820]"
                            checked={h.is_closed}
                            onChange={(e) => ch({ is_closed: e.target.checked })}
                          />
                          Closed
                        </label>
                        {!h.is_closed && (
                          <span className="flex items-center gap-2 text-sm">
                            <input
                              type="time"
                              aria-label={`${l} opening time`}
                              className="field !w-auto"
                              value={h.opens}
                              onChange={(e) => ch({ opens: e.target.value })}
                            />
                            to
                            <input
                              type="time"
                              aria-label={`${l} closing time`}
                              className="field !w-auto"
                              value={h.closes}
                              onChange={(e) => ch({ closes: e.target.value })}
                            />
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
                {err.hours && <p className="mt-2 text-sm font-medium text-[#B3261E]">{err.hours}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="chip"
                    onClick={() =>
                      set(
                        "hours",
                        d.hours.map((h, i) => (i > 0 && i < 5 ? { ...d.hours[0], day: h.day } : h)),
                      )
                    }
                  >
                    Use Monday for all weekdays
                  </button>
                  <button
                    type="button"
                    className="chip"
                    onClick={() =>
                      set(
                        "hours",
                        d.hours.map((h) => ({ ...h, opens: "00:00", closes: "23:59", is_closed: false })),
                      )
                    }
                  >
                    Open 24 hours, every day
                  </button>
                </div>
              </>
            )}
          </section>
          <p className="flex gap-3 rounded-xl bg-[#FFF4DC] p-4 leading-6 text-[#5C3A00]">
            <Icon name="Camera" className="mt-0.5 size-5 shrink-0" />
            You add the logo and photos from your dashboard once the listing is approved and yours.
          </p>
          <div aria-hidden className="absolute -left-[9999px]">
            <label>
              Leave this empty
              <input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
            </label>
          </div>
          <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
              {saved && d.name && (
                <>
                  <Check className="size-4 text-ok" aria-hidden />
                  <span>Draft saved on this device</span>
                </>
              )}
            </p>
            <div className="flex gap-2">
              <Link href="/add-business/" className="btn btn-outline">
                Back
              </Link>
              <button className="btn btn-primary !px-6">
                <Eye className="size-5" aria-hidden />
                Preview listing
              </button>
            </div>
          </div>
        </form>
      )}
      {step === 1 && (
        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1fr_22rem]">
          <article className="panel overflow-hidden" aria-label="Preview of your listing">
            <div className="flex h-28 items-start justify-end bg-navy p-4 sm:h-36">
              <span className="rounded-full bg-white px-3 py-1 text-sm font-bold text-navy">Preview</span>
            </div>
            <div className="p-5 sm:p-7">
              <span className="-mt-16 grid size-20 place-items-center rounded-2xl border-4 border-white bg-[#FDECEA] text-primary">
                <Icon name={type.icon} className="size-9" />
              </span>
              <h2 className="mt-3 text-3xl font-extrabold break-words">{d.name}</h2>
              <p className="mt-2 flex flex-wrap items-center gap-2">
                {[main, ...cats.filter((c) => d.more.includes(c.id))].filter(Boolean).map((c) => (
                  <span key={c!.id} className="rounded-full bg-muted px-3 py-1 text-sm font-semibold text-navy">
                    {c!.name}
                  </span>
                ))}
              </p>
              {d.summary && <p className="mt-4 text-lg leading-7">{d.summary}</p>}
              <ul className="mt-4 space-y-2">
                <li className="flex gap-2.5">
                  <MapPin className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                  <span>{`${d.address}, ${d.city}, TX ${d.zip_code}`}</span>
                </li>
                {d.phone && (
                  <li className="flex gap-2.5">
                    <Phone className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                    <span>{d.phone}</span>
                  </li>
                )}
                {d.website && (
                  <li className="flex gap-2.5">
                    <Globe className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                    <span className="break-all">
                      {host(/^https?:/.test(d.website) ? d.website : `https://${d.website}`)}
                    </span>
                  </li>
                )}
              </ul>
              {(d.description || d.services.length > 0 || d.has_hours) && (
                <div className="mt-6 grid gap-8 border-t border-border pt-6 md:grid-cols-2">
                  <div>
                    {d.description && (
                      <>
                        <h3 className="font-bold">About</h3>
                        <p className="mt-2 leading-7 whitespace-pre-line">{d.description}</p>
                      </>
                    )}
                    {d.services.length > 0 && (
                      <>
                        <h3 className={`font-bold ${d.description ? "mt-6" : ""}`}>Services</h3>
                        <ul className="mt-2 space-y-1.5">
                          {d.services.map((x) => (
                            <li key={x} className="flex gap-2">
                              <Check className="mt-0.5 size-5 shrink-0 text-ok" aria-hidden />
                              {x}
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                  {d.has_hours && (
                    <div>
                      <h3 className="flex items-center gap-2 font-bold">
                        <Clock className="size-5 text-primary" aria-hidden />
                        Opening hours
                      </h3>
                      <dl className="mt-2">
                        {WEEK.map(([day, l], i) => (
                          <div key={day} className="flex justify-between border-b border-border py-1.5 text-[0.95rem]">
                            <dt>{l}</dt>
                            <dd className="tabular-nums">
                              {d.hours[i].is_closed
                                ? "Closed"
                                : allDay(d.hours[i])
                                  ? "Open 24 hours"
                                  : `${time(d.hours[i].opens)} – ${time(d.hours[i].closes)}`}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                </div>
              )}
            </div>
          </article>
          <aside className="panel border-t-4 !border-t-primary p-5 sm:p-6 lg:sticky lg:top-32">
            <h2 className="text-xl font-extrabold">Ready to send?</h2>
            <p className="mt-2 leading-6">
              We read every listing before it goes live. You can follow it in your account.
            </p>
            <label className="mt-4 flex gap-3 leading-6">
              <input
                type="checkbox"
                className="mt-0.5 size-5 shrink-0 accent-[#CF1820]"
                checked={agree}
                onChange={(e) => setAgree(e.target.checked)}
              />
              <span>These details are correct, and I am allowed to add this business.</span>
            </label>
            {res && !res.ok && !res.errors && (
              <div role="alert" className="mt-4 rounded-lg bg-[#FDECEA] px-4 py-3 text-sm text-[#8C1D18]">
                <p>{res.message}</p>
                {res.matches && (
                  <>
                    <ul className="mt-2 list-disc pl-5">
                      {res.matches.map((m) => (
                        <li key={m.slug}>
                          <Link className="font-semibold underline" href={`/business/${m.slug}/`}>
                            {m.name}
                          </Link>
                          {m.address && `, ${m.address}`}
                        </li>
                      ))}
                    </ul>
                    <button type="button" className="btn btn-outline mt-3" disabled={busy} onClick={() => send(true)}>
                      Not listed. Submit anyway
                    </button>
                  </>
                )}
              </div>
            )}
            {signed ? (
              <button
                type="button"
                className="btn btn-primary mt-5 !min-h-12 w-full"
                disabled={!agree || busy}
                onClick={() => send()}
              >
                {busy ? "Sending…" : "Submit for review"}
              </button>
            ) : (
              <>
                <p className="mt-4 rounded-lg bg-muted p-3 text-sm leading-6">
                  You need a free account to send it. Your draft stays on this device.
                </p>
                <Link
                  className="btn btn-primary mt-3 !min-h-12 w-full"
                  href={`/register/?next=${encodeURIComponent(`${path}?step=preview`)}`}
                >
                  Create a free account
                </Link>
                <Link
                  className="btn btn-outline mt-2 !min-h-12 w-full"
                  href={`/login/?next=${encodeURIComponent(`${path}?step=preview`)}`}
                >
                  I have an account
                </Link>
              </>
            )}
            <button type="button" className="btn mt-2 w-full text-primary" onClick={() => to(0)}>
              <ArrowLeft className="size-4" aria-hidden />
              Edit details
            </button>
          </aside>
        </div>
      )}
      {step === 2 && (
        <div className="panel mt-5 p-7 text-center sm:p-12" role="status">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-[#E3F3E8] text-ok">
            <ShieldCheck className="size-8" aria-hidden />
          </span>
          <h2 className="mt-5 text-3xl font-extrabold">Thank you. Your listing is waiting for review.</h2>
          <p className="mx-auto mt-3 max-w-xl text-lg leading-8">
            {res?.message ??
              (d.role === ROLES[3]
                ? "We check the details and then publish it."
                : "We also have your request to manage it. Once we approve both, you can add photos and make changes.")}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/dashboard/submissions/" className="btn btn-primary !min-h-12 !px-6">
              See my submissions
            </Link>
            <button
              type="button"
              className="btn btn-outline !min-h-12 !px-6"
              onClick={() => {
                setD(blank());
                setAgree(false);
                setRes(null);
                setSaved(false);
                to(0);
              }}
            >
              Add another business
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
