"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { requestChange, requestRemoval, saveOffer, saveOwnerBusiness, saveReply } from "@/app/actions/member";
import { submitEvent } from "@/app/actions/public";
import { Form } from "@/components/site/form-kit";
import { eventFields } from "@/components/site/public-form";
import { DAYS } from "@/lib/format";
import type { Result } from "@/lib/validate";
import { Act } from "./action";
import { ImageInput } from "./image-input";
import { Card } from "./kit";
import { Pairs } from "./record-form";
type V = Record<string, unknown>;
const useSave = (f: (v: V) => Promise<Result>, done: string) => {
  const [e, setE] = useState<Record<string, string>>({}),
    [b, setB] = useState(false),
    r = useRouter();
  return {
    e,
    b,
    run: async (v: V) => {
      setB(true);
      const x = await f(v).catch(() => ({ ok: false, message: "The connection dropped. Try again." }) as Result);
      setB(false);
      setE(x.errors ?? {});
      if (x.ok) {
        toast.success(done);
        r.refresh();
      } else toast.error(x.message ?? "Not saved.");
      return x.ok;
    },
  };
};
const I = ({
  l,
  k,
  v,
  set,
  e,
  area,
  h,
}: {
  l: string;
  k: string;
  v: V;
  set: (v: V) => void;
  e: Record<string, string>;
  area?: boolean;
  h?: string;
}) => (
  <label className={`block text-sm font-semibold text-navy ${area ? "sm:col-span-2" : ""}`}>
    {l}
    {area ? (
      <textarea
        className="field mt-1"
        rows={k === "description" ? 8 : 3}
        value={String(v[k] ?? "")}
        onChange={(x) => set({ ...v, [k]: x.target.value })}
      />
    ) : (
      <input className="field mt-1" value={String(v[k] ?? "")} onChange={(x) => set({ ...v, [k]: x.target.value })} />
    )}
    <span className={`mt-1 block font-normal ${e[k] ? "text-[#B3261E]" : "text-muted-foreground"}`}>{e[k] ?? h}</span>
  </label>
);
export function OwnerInfo({
  id,
  b,
  cats,
  loc,
}: {
  id: string;
  b: V;
  cats: { id: string; name: string; section: string }[];
  loc: V;
}) {
  const tags = ["payment_methods", "amenities", "accessibility"],
    [v, setV] = useState<V>(() => ({
      ...b,
      ...Object.fromEntries(tags.map((k) => [k, ((b[k] as string[]) ?? []).join(", ")])),
    })),
    [c, setC] = useState<V>({
      name: b.name,
      phone: b.phone ?? "",
      website: b.website ?? "",
      primary_category_id: b.primary_category_id,
      opening_status: b.opening_status,
      address: loc.address ?? "",
      city: loc.city ?? "Katy",
      zip_code: loc.zip_code ?? "",
    }),
    s = useSave((x) => saveOwnerBusiness(id, x), "Saved"),
    q = useSave((x) => requestChange(id, x), "Sent for approval"),
    list = (k: string) =>
      String(v[k] ?? "")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
    f = (l: string, k: string, o: object = {}) => <I key={k} l={l} k={k} v={v} set={setV} e={s.e} {...o} />,
    g = (l: string, k: string) => <I key={k} l={l} k={k} v={c} set={setC} e={q.e} />;
  return (
    <div className="max-w-4xl space-y-5">
      <Card title="Details that need approval">
        <p className="mb-4 text-sm">We check these before they go live, to keep listings safe from hijacking.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {g("Business name", "name")}
          {g("Phone", "phone")}
          {g("Website", "website")}
          <label className="text-sm font-semibold text-navy">
            Main category
            <select
              className="field mt-1"
              value={String(c.primary_category_id ?? "")}
              onChange={(e) => setC({ ...c, primary_category_id: e.target.value })}
            >
              {cats.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          {g("Street address", "address")}
          {g("City", "city")}
          {g("ZIP code", "zip_code")}
          <label className="text-sm font-semibold text-navy">
            Status
            <select
              className="field mt-1"
              value={String(c.opening_status)}
              onChange={(e) => setC({ ...c, opening_status: e.target.value })}
            >
              {[
                ["open", "Open"],
                ["newly_opened", "Newly opened"],
                ["coming_soon", "Coming soon"],
                ["temporarily_closed", "Temporarily closed"],
                ["closed", "Permanently closed"],
              ].map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button type="button" className="btn btn-primary mt-4" disabled={q.b} onClick={() => q.run(c)}>
          {q.b ? "Sending…" : "Request these changes"}
        </button>
      </Card>
      <Card title="Description and details">
        <div className="grid gap-4 sm:grid-cols-2">
          {f("Short description", "summary", { area: true, h: "Up to 400 characters." })}
          {f("Full description", "description", { area: true })}
          {f("Public email", "email")}
          {f("Booking link", "booking_url")}
          {f("Facebook", "facebook")}
          {f("Instagram", "instagram")}
          {f("X", "x_url")}
          {f("YouTube", "youtube")}
          <label className="text-sm font-semibold text-navy">
            Price level
            <select
              className="field mt-1"
              value={String(v.price_range ?? "")}
              onChange={(e) => setV({ ...v, price_range: e.target.value })}
            >
              <option value="">Not shown</option>
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {"$".repeat(n)}
                </option>
              ))}
            </select>
          </label>
          {f("Parking", "parking")}
          {f("Payment methods", "payment_methods", { h: "Separate with commas." })}
          {f("Amenities", "amenities", { h: "Separate with commas." })}
          {f("Accessibility", "accessibility", { h: "For example, Wheelchair accessible." })}
        </div>
        <h3 className="mt-5 mb-2 font-bold">Common questions</h3>
        <Pairs
          multiline
          keys={["q", "a"]}
          labels={["Question", "Answer"]}
          value={(v.faqs as Record<string, string>[]) ?? []}
          onChange={(x) => setV({ ...v, faqs: x })}
        />
        <button
          type="button"
          className="btn btn-primary mt-4"
          disabled={s.b}
          onClick={() =>
            s.run({
              ...v,
              price_range: v.price_range ?? "",
              ...Object.fromEntries(tags.map((k) => [k, list(k)])),
              faqs: ((v.faqs as { q?: string; a?: string }[]) ?? []).map((x) => ({ q: x.q ?? "", a: x.a ?? "" })),
            })
          }
        >
          {s.b ? "Saving…" : "Save details"}
        </button>
      </Card>
      <Card title="Remove this listing">
        <p className="mb-3 text-sm">Closed for good, or do not want to be listed? Ask us to take it down.</p>
        <Act
          danger
          note="Reason"
          confirm="We will review your request."
          done="Request sent"
          run={(t) => requestRemoval(id, t)}
        >
          Request removal
        </Act>
      </Card>
    </div>
  );
}
export function OwnerImages({ id, b }: { id: string; b: V }) {
  const [v, setV] = useState({
      logo_url: b.logo_url as string | null,
      cover_url: b.cover_url as string | null,
      cover_alt: (b.cover_alt as string) ?? "",
    }),
    s = useSave((x) => saveOwnerBusiness(id, x), "Images saved");
  return (
    <Card title="Logo and cover">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-sm font-semibold text-navy">Logo</p>
          <ImageInput label="logo" value={v.logo_url} onChange={(u) => setV({ ...v, logo_url: u })} />
        </div>
        <div>
          <p className="mb-1 text-sm font-semibold text-navy">Cover photo</p>
          <ImageInput label="cover photo" value={v.cover_url} onChange={(u) => setV({ ...v, cover_url: u })} />
          <input
            className="field mt-2"
            aria-label="Describe the cover photo"
            placeholder="Describe the cover photo"
            value={v.cover_alt}
            onChange={(e) => setV({ ...v, cover_alt: e.target.value })}
          />
        </div>
      </div>
      <button
        type="button"
        className="btn btn-primary mt-4"
        disabled={s.b}
        onClick={() => s.run({ ...b, ...v, price_range: b.price_range ?? "" })}
      >
        {s.b ? "Saving…" : "Save images"}
      </button>
    </Card>
  );
}
export function ReplyBox({ review, initial, status }: { review: string; initial?: string; status?: string }) {
  const [t, setT] = useState(initial ?? ""),
    [o, setO] = useState(!initial);
  return o ? (
    <div className="mt-3">
      <textarea
        aria-label="Your reply"
        className="field"
        rows={3}
        value={t}
        onChange={(e) => setT(e.target.value)}
        placeholder="Thank them, or explain how you will put it right."
      />
      <div className="mt-2">
        <Act small primary done="Reply sent for approval" run={() => saveReply(review, t)}>
          {initial ? "Update reply" : "Reply"}
        </Act>
      </div>
    </div>
  ) : (
    <div className="mt-3 border-l-4 border-teal pl-4">
      <p className="text-sm font-semibold">
        Your reply{status === "pending" ? " (waiting for approval)" : status === "rejected" ? " (not approved)" : ""}
      </p>
      <p className="text-sm whitespace-pre-line">{initial}</p>
      <button type="button" className="mt-1 text-sm font-semibold text-primary underline" onClick={() => setO(true)}>
        Edit reply
      </button>
    </div>
  );
}
export function OwnerEventForm({ biz }: { biz: string }) {
  const [s] = useState(() => Date.now()),
    r = useRouter();
  return (
    <Form
      start={s}
      submit="Submit for review"
      fields={eventFields}
      action={async (v) => {
        const x = await submitEvent(v, biz);
        if (x.ok) r.refresh();
        return x;
      }}
      done={<p className="font-semibold text-navy">Sent. Your event will appear after we check it.</p>}
    />
  );
}
export function OfferForm({ biz }: { biz: string }) {
  const E = { title: "", kind: "deal", description: "", time_text: "", terms: "", starts_on: "", ends_on: "" },
    [v, setV] = useState<V>(E),
    [d, setD] = useState<number[]>([]),
    s = useSave((x) => saveOffer(biz, x), "Offer sent for approval"),
    f = (l: string, k: string, o: object = {}) => <I key={k} l={l} k={k} v={v} set={setV} e={s.e} {...o} />;
  return (
    <Card title="Add an offer">
      <div className="grid gap-4 sm:grid-cols-2">
        {f("Offer", "title", { h: "For example, 10% off oil changes" })}
        <label className="text-sm font-semibold text-navy">
          Type
          <select className="field mt-1" value={String(v.kind)} onChange={(e) => setV({ ...v, kind: e.target.value })}>
            <option value="deal">Deal</option>
            <option value="kids-eat-free">Kids eat free</option>
            <option value="happy-hour">Happy hour</option>
          </select>
        </label>
        {f("Details", "description", { area: true })}
        <fieldset className="sm:col-span-2">
          <legend className="text-sm font-semibold text-navy">Days (none means every day)</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5, 6, 0].map((n) => (
              <button
                key={n}
                type="button"
                className="chip"
                aria-pressed={d.includes(n)}
                onClick={() => setD(d.includes(n) ? d.filter((x) => x !== n) : [...d, n])}
              >
                {DAYS[n].slice(0, 3)}
              </button>
            ))}
          </div>
        </fieldset>
        {f("Time", "time_text", { h: "For example, 3 p.m. to 6 p.m." })}
        {f("Terms", "terms")}
        {(["starts_on", "ends_on"] as const).map((k) => (
          <label key={k} className="text-sm font-semibold text-navy">
            {k === "starts_on" ? "Starts" : "Ends"}
            <input
              type="date"
              className="field mt-1"
              value={String(v[k])}
              onChange={(e) => setV({ ...v, [k]: e.target.value })}
            />
            {s.e[k] && <span className="font-normal text-[#B3261E]">{s.e[k]}</span>}
          </label>
        ))}
      </div>
      <button
        type="button"
        className="btn btn-primary mt-4"
        disabled={s.b}
        onClick={async () => {
          if (await s.run({ ...v, days: d })) {
            setV(E);
            setD([]);
          }
        }}
      >
        {s.b ? "Sending…" : "Submit offer"}
      </button>
    </Card>
  );
}
