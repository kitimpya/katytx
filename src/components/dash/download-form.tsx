"use client";
import { Download } from "lucide-react";
import { useState } from "react";
import { Card } from "./kit";
const S = [
  ["", "All sections"],
  ["restaurants", "Restaurants"],
  ["shopping", "Shopping"],
  ["directory", "Services"],
];
export function DownloadForm({
  all,
  live,
  cats,
}: {
  all: number;
  live: number;
  cats: { id: string; name: string; section: string }[];
}) {
  const [f, setF] = useState({ status: "published", section: "", category: "", has: "" }),
    set = (k: string) => (e: React.ChangeEvent<HTMLSelectElement>) =>
      setF({ ...f, [k]: e.target.value, ...(k === "section" ? { category: "" } : {}) }),
    q = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString(),
    pick = (k: keyof typeof f, l: string, o: string[][]) => (
      <label className="text-sm font-semibold text-navy">
        {l}
        <select className="field mt-1" value={f[k]} onChange={set(k)}>
          {o.map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
      </label>
    );
  return (
    <div className="max-w-4xl space-y-5">
      <Card title="Choose what to download">
        <div className="grid gap-4 sm:grid-cols-2">
          {pick("status", "Status", [
            ["published", `Live on the website (${live.toLocaleString("en-US")})`],
            ["", `Everything (${all.toLocaleString("en-US")})`],
            ["pending", "Waiting for approval"],
            ["draft", "Drafts"],
            ["archived", "Archived"],
          ])}
          {pick("section", "Section", S)}
          {pick("category", "Main category", [
            ["", "All categories"],
            ...cats
              .filter((c) => !f.section || c.section === f.section)
              .map((c) => [
                c.id,
                `${c.name}${f.section ? "" : ` (${S.find((x) => x[0] === c.section)?.[1] ?? c.section})`}`,
              ]),
          ])}
          {pick("has", "Contact details", [
            ["", "All businesses"],
            ["phone", "Has a phone number"],
            ["email", "Has an email"],
            ["website", "Has a website"],
            ["no_website", "Has no website"],
          ])}
        </div>
        <a href={`/api/admin/businesses/?${q}`} download className="btn btn-primary mt-5 !min-h-12 !px-6">
          <Download className="size-5" aria-hidden />
          Download CSV
        </a>
        <p className="mt-3 text-sm text-muted-foreground">A full download takes a few seconds to start.</p>
      </Card>
      <Card title="What is in the file">
        <p className="text-sm leading-6">
          Name, status, categories, phone, email, website, social links, street address, city, ZIP code, county,
          neighborhood, map position, opening hours, price range, services, description, rating, number of reviews,
          verified, claimed, featured, badges, page address, source and dates.
        </p>
      </Card>
    </div>
  );
}
