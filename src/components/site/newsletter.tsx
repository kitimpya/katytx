"use client";
import Link from "next/link";
import { Mail } from "lucide-react";
import { useState, useTransition } from "react";
import { confirmSubscription, subscribe, unsubscribe } from "@/app/actions/newsletter";
import { useLang } from "@/lib/lang";
import { track } from "@/lib/track";
import type { Result } from "@/lib/validate";
export function NewsletterForm() {
  const lang = useLang(),
    [start] = useState(() => Date.now()),
    [email, setEmail] = useState(""),
    [trap, setTrap] = useState(""),
    [res, setRes] = useState<Result | null>(null),
    [busy, go] = useTransition();
  if (res?.ok)
    return (
      <p role="status" className="rounded-xl border-2 border-ok bg-white p-4 font-semibold text-navy">
        {res.message}
      </p>
    );
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        go(async () => {
          const r = await subscribe({ email, lang, company_url: trap, elapsed: Date.now() - start }).catch(
            (): Result => ({ ok: false, message: "The connection dropped. Try again." }),
          );
          if (r.ok) track("contact_submit", { label: "newsletter" });
          setRes(r);
        });
      }}
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Email address</span>
          <Mail className="pointer-events-none absolute top-3.5 left-3.5 size-5 text-muted-foreground" aria-hidden />
          <input
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            className="field !h-12 !pl-11 !text-base"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={res ? true : undefined}
            aria-describedby={res ? "news-error" : undefined}
          />
        </label>
        <button className="btn btn-primary !min-h-12 !px-6 !text-base" disabled={busy}>
          {busy ? "Saving…" : "Subscribe"}
        </button>
      </div>
      <input
        type="text"
        name="company_url"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        className="absolute -left-[9999px] size-px"
        value={trap}
        onChange={(e) => setTrap(e.target.value)}
      />
      {res && !res.ok && (
        <p id="news-error" role="alert" className="mt-2 font-semibold text-[#B3261E]">
          {res.message}
        </p>
      )}
      <p className="mt-2.5 text-sm text-muted-foreground">
        <span>Free. Unsubscribe any time.</span>{" "}
        <Link href="/privacy-policy/" className="underline underline-offset-2">
          Privacy Policy
        </Link>
      </p>
    </form>
  );
}
/** The visitor presses a button, because email scanners open links by themselves. */
export function NewsletterStep({ kind, t }: { kind: "confirm" | "unsubscribe"; t: string }) {
  const [res, setRes] = useState<Result | null>(null),
    [busy, go] = useTransition(),
    yes = kind === "confirm";
  if (res?.ok)
    return (
      <p role="status" className="max-w-xl rounded-xl border-2 border-ok bg-white p-5 font-semibold text-navy">
        {yes ? "You are subscribed. Welcome to Explore Katy." : "You are unsubscribed. We will not email you again."}
      </p>
    );
  return (
    <div className="max-w-xl">
      <button
        type="button"
        disabled={busy}
        className="btn btn-primary !min-h-12 !px-6 !text-base"
        onClick={() => go(async () => setRes(await (yes ? confirmSubscription : unsubscribe)(t)))}
      >
        {busy ? "Saving…" : yes ? "Confirm subscription" : "Unsubscribe"}
      </button>
      {res && (
        <div className="mt-5 space-y-5">
          <p role="alert" className="font-semibold text-[#B3261E]">
            {res.message}
          </p>
          <NewsletterForm />
        </div>
      )}
    </div>
  );
}
