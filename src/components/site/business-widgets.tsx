"use client";
import Link from "next/link";
import { Star } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { reportReview, submitInquiry, submitReview } from "@/app/actions/public";
import { useNow } from "@/components/tools/use-now";
import { useSignedIn } from "@/lib/session-hint";
import { track } from "@/lib/track";
import type { Result } from "@/lib/validate";
import { Form } from "./form-kit";
export function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-navy">Your rating</legend>
      <div className="mt-1 flex">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            aria-pressed={value === n}
            onClick={() => onChange(n)}
            className="grid size-11 place-items-center"
          >
            <Star className={`size-7 ${n <= value ? "fill-amber text-amber" : "text-[#9FB3C8]"}`} />
          </button>
        ))}
      </div>
    </fieldset>
  );
}
export function ReviewForm({
  id,
  name,
  initial,
  onDone,
}: {
  id: string;
  name: string;
  initial?: { rating: number; title: string | null; body: string };
  onDone?: () => void;
}) {
  const signed = useSignedIn(),
    path = usePathname(),
    [n, setN] = useState(initial?.rating ?? 0),
    [title, setT] = useState(initial?.title ?? ""),
    [body, setB] = useState(initial?.body ?? ""),
    [r, setR] = useState<Result | null>(null),
    [busy, setBusy] = useState(false);
  if (!signed && !initial)
    return (
      <p className="panel p-5">
        Been here?{" "}
        <Link className="font-semibold text-primary underline" href={`/login/?next=${path}`}>
          Sign in to write a review
        </Link>
        .
      </p>
    );
  if (r?.ok)
    return (
      <p role="status" className="rounded-xl border-2 border-teal bg-white p-5 font-semibold text-navy">
        {r.message ?? "Thank you. Your review will appear after we check it."}
      </p>
    );
  return (
    <form
      className="panel space-y-4 p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const x = await submitReview(id, { rating: n, title, body }).catch(() => ({
          ok: false,
          message: "The connection dropped. Try again.",
        }));
        setR(x);
        setBusy(false);
        if (x.ok) onDone?.();
      }}
    >
      <h3 className="text-lg font-bold">Review {name}</h3>
      <StarInput value={n} onChange={setN} />
      {r?.errors?.rating && <p className="text-sm text-[#B3261E]">{r.errors.rating}</p>}
      <label className="block text-sm font-semibold text-navy">
        Title <span className="font-normal text-muted-foreground">(optional)</span>
        <input className="field mt-1" maxLength={120} value={title} onChange={(e) => setT(e.target.value)} />
      </label>
      <label className="block text-sm font-semibold text-navy">
        Your review
        <textarea
          className="field mt-1"
          rows={5}
          maxLength={4000}
          value={body}
          onChange={(e) => setB(e.target.value)}
        />
      </label>
      {r?.errors?.body && <p className="text-sm text-[#B3261E]">{r.errors.body}</p>}
      {r && !r.ok && !r.errors && (
        <p role="alert" className="text-sm text-[#B3261E]">
          {r.message}
        </p>
      )}
      <button className="btn btn-primary" disabled={busy}>
        {busy ? "Sending…" : "Send review"}
      </button>
    </form>
  );
}
export function InquiryForm({ id, name }: { id: string; name: string }) {
  const [start] = useState(() => Date.now());
  return (
    <details className="group">
      <summary className="btn btn-outline list-none [&::-webkit-details-marker]:hidden">Send a message</summary>
      <div className="mt-4">
        <Form
          start={start}
          submit="Send message"
          action={async (v) => {
            const r = await submitInquiry(id, v);
            if (r.ok) track("inquiry", { entity_type: "business", entity_id: id });
            return r;
          }}
          done={<p className="font-semibold text-navy">Sent. {name} can reply to your email address.</p>}
          fields={[
            { name: "name", label: "Your name", required: true, half: true, auto: "name" },
            { name: "email", label: "Email", type: "email", required: true, half: true, auto: "email" },
            { name: "phone", label: "Phone", type: "tel", auto: "tel" },
            { name: "message", label: "Message", type: "textarea", required: true, rows: 4 },
          ]}
        />
      </div>
    </details>
  );
}
export function ReportReview({ id }: { id: string }) {
  const signed = useSignedIn(),
    [open, setO] = useState(false),
    [t, setT] = useState(""),
    [m, setM] = useState("");
  if (!signed) return null;
  return m ? (
    <p role="status" className="text-sm">
      {m}
    </p>
  ) : open ? (
    <form
      className="mt-2 flex flex-wrap gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const r = await reportReview(id, t);
        setM(r.ok ? "Reported. We will look at it." : (r.message ?? "Try again."));
      }}
    >
      <label className="sr-only" htmlFor={"rr" + id}>
        What is wrong?
      </label>
      <input
        id={"rr" + id}
        className="field flex-1"
        value={t}
        onChange={(e) => setT(e.target.value)}
        placeholder="What is wrong with this review?"
      />
      <button className="btn btn-outline">Send</button>
    </form>
  ) : (
    <button type="button" className="py-1 text-sm text-muted-foreground underline" onClick={() => setO(true)}>
      Report review
    </button>
  );
}
export function OpenBadge({ hours }: { hours: { d: number; o: number; c: number }[] }) {
  const now = useNow(30000),
    v = ((): boolean | null => {
      if (now == null) return null;
      const p = Object.fromEntries(
          new Intl.DateTimeFormat("en-US", {
            timeZone: "America/Chicago",
            weekday: "short",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23",
          })
            .formatToParts(new Date(now))
            .map((x) => [x.type, x.value]),
        ),
        d = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday),
        m = +p.hour * 60 + +p.minute;
      return hours.some(
        (h) =>
          (h.d === d && (h.c > h.o ? m >= h.o && m < h.c : m >= h.o)) || (h.d === (d + 6) % 7 && h.c < h.o && m < h.c),
      );
    })();
  return (
    <span className={`font-bold ${v ? "text-teal-dark" : "text-muted-foreground"}`}>
      {v == null ? "" : v ? "Open now" : "Closed now"}
    </span>
  );
}
