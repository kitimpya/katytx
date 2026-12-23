"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { findBusinesses, giveBadge, takeBadge } from "@/app/actions/admin";
import { AWARD, AWARDS } from "@/lib/badges";
import { fmtDate } from "@/lib/format";
import { Act } from "./action";
import { Card } from "./kit";
import Link from "./link";
type Biz = { id: string; name: string; sub: string | null };
export type Given = {
  id: string;
  business_id: string;
  badge: string;
  note: string | null;
  awarded_on: string;
  expires_on: string | null;
  name: string;
  slug: string;
  address: string | null;
};
/** Gives a badge. On a business page the business is already chosen. */
export function GiveBadge({ biz, given = [] }: { biz?: Biz; given?: Given[] }) {
  const router = useRouter(),
    [b, setB] = useState<Biz | null>(biz ?? null),
    [q, setQ] = useState(""),
    [hits, setHits] = useState<Biz[] | null>(null),
    [kind, setKind] = useState(""),
    [until, setUntil] = useState(""),
    [note, setNote] = useState("");
  return (
    <Card title={biz ? "Badges" : "Give a badge"}>
      {biz && <BadgeList items={given} />}
      {!biz &&
        (b ? (
          <p className="flex flex-wrap items-center gap-3">
            <span>
              <strong className="text-navy">{b.name}</strong>
              {b.sub ? `, ${b.sub}` : ""}
            </span>
            <button type="button" className="chip" onClick={() => setB(null)}>
              Change
            </button>
          </p>
        ) : (
          <>
            <form
              className="flex max-w-xl gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                if (q.trim().length > 1) setHits(await findBusinesses(q));
              }}
            >
              <input
                className="field"
                aria-label="Business name"
                placeholder="Business name"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <button className="btn btn-outline">Find</button>
            </form>
            {hits && (
              <ul className="mt-2 max-w-xl divide-y divide-border rounded-2xl border border-border">
                {hits.map((h) => (
                  <li key={h.id}>
                    <button
                      type="button"
                      className="min-h-11 w-full px-4 py-2 text-left text-sm hover:bg-muted"
                      onClick={() => {
                        setB(h);
                        setHits(null);
                      }}
                    >
                      <strong className="text-navy">{h.name}</strong>, {h.sub}
                    </button>
                  </li>
                ))}
                {!hits.length && <li className="px-4 py-3 text-sm">No business has that name.</li>}
              </ul>
            )}
          </>
        ))}
      {b && (
        <div className="mt-4">
          <fieldset>
            <legend className="sr-only">Badge</legend>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {AWARDS.map((a) => (
                <label
                  key={a.k}
                  className="flex cursor-pointer flex-col gap-2 rounded-2xl border border-border p-3 has-[:checked]:border-primary has-[:checked]:bg-tint has-[:focus-visible]:outline-2"
                >
                  <span className="flex items-center gap-2 font-semibold text-navy">
                    <input
                      type="radio"
                      name={`badge-${b.id}`}
                      className="size-4 accent-[#CF1820]"
                      checked={kind === a.k}
                      onChange={() => setKind(a.k)}
                    />
                    {a.l}
                  </span>
                  <span className="text-xs leading-5 text-muted-foreground">{a.rule}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-4 grid gap-4 sm:grid-cols-[14rem_1fr]">
            <label className="text-sm font-semibold text-navy">
              Ends on (optional)
              <input type="date" className="field mt-1" value={until} onChange={(e) => setUntil(e.target.value)} />
            </label>
            <label className="text-sm font-semibold text-navy">
              Private note (optional)
              <input
                className="field mt-1"
                maxLength={300}
                value={note}
                placeholder="Why you gave it"
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
          </div>
          <div className="mt-4">
            <Act
              primary
              done="Badge given"
              run={async () => {
                const r = await giveBadge(b.id, kind, note, until);
                if (r.ok) {
                  setKind("");
                  setUntil("");
                  setNote("");
                  if (!biz) setB(null);
                  router.refresh();
                }
                return r;
              }}
            >
              Give badge
            </Act>
          </div>
        </div>
      )}
    </Card>
  );
}
export function BadgeList({ items, names }: { items: Given[]; names?: boolean }) {
  if (!items.length)
    return (
      <p className="text-sm text-muted-foreground">
        {names ? "No badges given yet." : "This business has no badges yet."}
      </p>
    );
  return (
    <ul className="divide-y divide-border">
      {items.map((g) => (
        <li key={g.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3">
          <img src={`/badges/${g.badge}-white.svg`} alt={AWARD[g.badge]?.l ?? g.badge} className="h-11 w-auto" />
          <div className="min-w-0 flex-1 text-sm">
            {names && (
              <Link className="font-semibold text-primary" href={`/admin/businesses/${g.business_id}/`}>
                {g.name}
              </Link>
            )}
            <p className="text-muted-foreground">
              {names && g.address ? `${g.address}. ` : ""}Given {fmtDate(g.awarded_on)}.
              {g.expires_on ? ` Ends ${fmtDate(g.expires_on)}.` : ""}
              {g.note ? ` ${g.note}` : ""}
            </p>
          </div>
          <Act
            small
            danger
            done="Badge removed"
            confirm={`Remove the ${AWARD[g.badge]?.l ?? g.badge} badge from ${g.name}?`}
            run={() => takeBadge(g.id, g.business_id)}
          >
            Remove
          </Act>
        </li>
      ))}
    </ul>
  );
}
