"use client";
import Link from "next/link";
import { useState } from "react";
import type { Listing } from "@/lib/types";
export function ClaimSearch() {
  const [q, setQ] = useState(""),
    [r, setR] = useState<Listing[] | null>(null),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState("");
  return (
    <div className="max-w-3xl">
      <ol className="mb-6 list-decimal space-y-1 pl-5">
        <li>Find your listing below.</li>
        <li>Tell us how you are connected to it, and attach proof if you have it.</li>
        <li>We check it and tell you the result in your dashboard.</li>
      </ol>
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={async (e) => {
          e.preventDefault();
          if (q.trim().length < 2) return;
          setBusy(true);
          setErr("");
          try {
            const x = await fetch(`/api/search/?lim=12&q=${encodeURIComponent(q)}`);
            if (!x.ok) throw 0;
            setR((await x.json()).rows);
          } catch {
            setErr("Search did not finish. Try again.");
          }
          setBusy(false);
        }}
      >
        <label className="sr-only" htmlFor="cq">
          Business name
        </label>
        <input
          id="cq"
          className="field !h-12 !text-base sm:flex-1"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Business name"
        />
        <button className="btn btn-primary !min-h-12" disabled={busy}>
          {busy ? "Searching…" : "Find my business"}
        </button>
      </form>
      <div aria-live="polite">
        {err && <p className="mt-3 text-[#B3261E]">{err}</p>}
        {r &&
          (r.length ? (
            <ul className="panel mt-5 divide-y divide-border">
              {r.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <p className="font-bold text-navy">{b.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {[b.category, b.address, b.zip_code].filter(Boolean).join(", ")}
                    </p>
                  </div>
                  <Link className="btn btn-outline" href={`/dashboard/claim/?business=${b.id}`} prefetch={false}>
                    Claim
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5">
              We could not find it.{" "}
              <Link className="font-semibold text-primary underline" href="/add-business/">
                Add your business
              </Link>{" "}
              instead.
            </p>
          ))}
      </div>
    </div>
  );
}
