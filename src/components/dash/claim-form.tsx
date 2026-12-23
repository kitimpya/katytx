"use client";
import Link from "@/components/dash/link";
import { useState } from "react";
import { submitClaim } from "@/app/actions/public";
import type { Result } from "@/lib/validate";
export function ClaimForm({ id, name, me }: { id: string; name: string; me: string }) {
  const [r, setR] = useState<Result | null>(null),
    [b, setB] = useState(false),
    E = (k: string) => r?.errors?.[k] && <p className="mt-1 text-sm font-medium text-[#B3261E]">{r.errors[k]}</p>;
  if (r?.ok)
    return (
      <div role="status" className="panel max-w-2xl border-2 !border-ok p-6">
        <p className="font-bold text-navy">We have your claim for {name}.</p>
        <p className="mt-2">
          We will check it and tell you here. Follow it in{" "}
          <Link className="font-semibold text-primary underline" href="/dashboard/submissions/">
            My Submissions
          </Link>
          .
        </p>
      </div>
    );
  return (
    <form
      className="panel max-w-2xl space-y-4 p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setB(true);
        setR(
          await submitClaim(id, f).catch(() => ({
            ok: false,
            message: "The upload did not finish. Use smaller files and try again.",
          })),
        );
        setB(false);
      }}
    >
      <label className="block text-sm font-semibold text-navy">
        Your name
        <input name="contact_name" className="field mt-1" defaultValue={me} />
        {E("contact_name")}
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-navy">
          Your role
          <input name="job_title" className="field mt-1" placeholder="Owner, manager" />
        </label>
        <label className="block text-sm font-semibold text-navy">
          Phone we can call
          <input name="phone" type="tel" className="field mt-1" />
        </label>
      </div>
      <label className="block text-sm font-semibold text-navy">
        How are you connected to {name}?<textarea name="message" rows={4} className="field mt-1" />
        {E("message")}
      </label>
      <div>
        <label className="block text-sm font-semibold text-navy" htmlFor="ev">
          Proof <span className="font-normal text-muted-foreground">(optional, but it speeds things up)</span>
        </label>
        <input
          id="ev"
          name="evidence"
          type="file"
          multiple
          accept="application/pdf,image/jpeg,image/png,image/webp"
          className="mt-2 text-sm"
        />
        <p className="mt-1 text-sm text-muted-foreground">
          Up to 3 files, 5 MB in total. A business license, utility bill or storefront photo works. Cover account
          numbers. Only administrators can open these.
        </p>
        {E("evidence")}
      </div>
      {r && !r.ok && r.message && (
        <p role="alert" className="rounded-lg bg-[#FDECEA] px-4 py-3 text-sm text-[#8C1D18]">
          {r.message}
        </p>
      )}
      <button className="btn btn-primary" disabled={b}>
        {b ? "Sending…" : "Send claim"}
      </button>
    </form>
  );
}
