"use client";
import { ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { saveCategories, saveGallery, saveHours, saveLocations, saveServices } from "@/app/actions/shared";
import { findBusinesses, mergeBusinesses, setOwner } from "@/app/actions/admin";
import { DAYS } from "@/lib/format";
import type { Hour, Loc } from "@/lib/types";
import { Act } from "./action";
import { Card } from "./kit";
import { upload } from "./image-input";
type HR = {
  day: number | null;
  date: string | null;
  opens: string | null;
  closes: string | null;
  is_closed: boolean;
  note: string | null;
};
export function HoursEditor({ location, label, hours }: { location: string; label: string; hours: Hour[] }) {
  const [h, setH] = useState<HR[]>(() =>
    hours.map((x) => ({
      day: x.day,
      date: x.date,
      opens: x.opens?.slice(0, 5) ?? "",
      closes: x.closes?.slice(0, 5) ?? "",
      is_closed: x.is_closed,
      note: x.note,
    })),
  );
  const set = (x: HR, y: Partial<HR>) => setH(h.map((z) => (z === x ? { ...z, ...y } : z))),
    add = (y: Partial<HR>) =>
      setH([...h, { day: null, date: null, opens: "09:00", closes: "17:00", is_closed: false, note: null, ...y }]);
  const row = (x: HR, k: number) => (
    <div key={k} className="flex flex-wrap items-center gap-2">
      {x.day == null && (
        <>
          <input
            type="date"
            aria-label="Date"
            className="field !w-auto"
            value={x.date ?? ""}
            onChange={(e) => set(x, { date: e.target.value })}
          />
          <input
            aria-label="Holiday name"
            placeholder="Holiday"
            className="field !w-36"
            value={x.note ?? ""}
            onChange={(e) => set(x, { note: e.target.value })}
          />
        </>
      )}
      {!x.is_closed && (
        <>
          <input
            type="time"
            aria-label="Opens"
            className="field !w-auto"
            value={x.opens ?? ""}
            onChange={(e) => set(x, { opens: e.target.value })}
          />
          to
          <input
            type="time"
            aria-label="Closes"
            className="field !w-auto"
            value={x.closes ?? ""}
            onChange={(e) => set(x, { closes: e.target.value })}
          />
        </>
      )}
      <label className="flex items-center gap-1.5 text-sm">
        <input
          type="checkbox"
          className="size-4"
          checked={x.is_closed}
          onChange={(e) => set(x, { is_closed: e.target.checked })}
        />
        Closed
      </label>
      <button
        type="button"
        aria-label="Remove"
        className="grid size-9 place-items-center text-[#B3261E]"
        onClick={() => setH(h.filter((z) => z !== x))}
      >
        <Trash2 className="size-4" />
      </button>
    </div>
  );
  return (
    <Card title={`Opening hours${label ? `: ${label}` : ""}`}>
      <div className="divide-y divide-border">
        {[1, 2, 3, 4, 5, 6, 0].map((d) => {
          const l = h.filter((x) => x.day === d);
          return (
            <div key={d} className="flex flex-wrap items-start gap-3 py-2.5">
              <span className="w-24 pt-2.5 text-sm font-semibold">{DAYS[d]}</span>
              <div className="space-y-2">
                {l.map(row)}
                {!l.length && <span className="inline-block pt-2.5 text-sm text-muted-foreground">Not listed</span>}
              </div>
              <button type="button" className="chip ml-auto" onClick={() => add({ day: d })}>
                <Plus className="size-3.5" />
                Add
              </button>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        For 24 hours, set both times to 12:00 AM. If closing is earlier than opening, we treat it as the next day.
      </p>
      <h3 className="mt-5 mb-2 font-bold">Holiday hours</h3>
      <div className="space-y-2">
        {h.filter((x) => x.day == null).map(row)}
        <button type="button" className="btn btn-outline !min-h-9" onClick={() => add({ is_closed: true, date: "" })}>
          <Plus className="size-4" />
          Add a holiday
        </button>
      </div>
      <div className="mt-5 flex gap-2">
        <Act primary done="Hours saved" run={() => saveHours(location, h)}>
          Save hours
        </Act>
        {h.some((x) => x.day === 1) && (
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              const m = h.filter((x) => x.day === 1);
              setH([
                ...h.filter((x) => x.day == null || ![2, 3, 4, 5].includes(x.day)),
                ...[2, 3, 4, 5].flatMap((d) => m.map((x) => ({ ...x, day: d }))),
              ]);
            }}
          >
            Copy Monday to weekdays
          </button>
        )}
      </div>
    </Card>
  );
}
export function ServicesEditor({
  biz,
  items,
}: {
  biz: string;
  items: { name: string; description: string | null; price: string | null }[];
}) {
  const [l, setL] = useState(() =>
      items.map((x) => ({ name: x.name, description: x.description ?? "", price: x.price ?? "" })),
    ),
    set = (i: number, y: object) => setL(l.map((x, j) => (j === i ? { ...x, ...y } : x)));
  return (
    <Card title="Products, services and prices">
      <div className="space-y-2">
        {l.map((x, i) => (
          <div key={i} className="grid gap-2 rounded-lg bg-muted p-2 sm:grid-cols-[1fr_1.4fr_8rem_auto]">
            <input
              className="field"
              aria-label="Name"
              placeholder="Name"
              value={x.name}
              onChange={(e) => set(i, { name: e.target.value })}
            />
            <input
              className="field"
              aria-label="Description"
              placeholder="Description"
              value={x.description}
              onChange={(e) => set(i, { description: e.target.value })}
            />
            <input
              className="field"
              aria-label="Price"
              placeholder="Price"
              value={x.price}
              onChange={(e) => set(i, { price: e.target.value })}
            />
            <button
              type="button"
              aria-label="Remove"
              className="grid size-11 place-items-center text-[#B3261E]"
              onClick={() => setL(l.filter((_, j) => j !== i))}
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => setL([...l, { name: "", description: "", price: "" }])}
        >
          <Plus className="size-4" />
          Add
        </button>
        <Act primary done="Services saved" run={() => saveServices(biz, l)}>
          Save services
        </Act>
      </div>
    </Card>
  );
}
export function GalleryEditor({ biz, items }: { biz: string; items: { url: string; alt: string | null }[] }) {
  const [l, setL] = useState(() => items.map((x) => ({ url: x.url, alt: x.alt ?? "" }))),
    [busy, setB] = useState(false),
    [err, setErr] = useState("");
  return (
    <Card title="Photo gallery">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {l.map((x, i) => (
          <div key={x.url} className="rounded-lg border border-border p-2">
            <img src={x.url} alt="" className="aspect-[4/3] w-full rounded-md object-cover" />
            <input
              className="field mt-2"
              aria-label="Photo description"
              placeholder="Describe the photo"
              value={x.alt}
              onChange={(e) => setL(l.map((y, j) => (j === i ? { ...y, alt: e.target.value } : y)))}
            />
            <div className="mt-1 flex justify-between">
              <button
                type="button"
                className="grid size-9 place-items-center"
                aria-label="Move earlier"
                disabled={!i}
                onClick={() => {
                  const n = [...l];
                  [n[i - 1], n[i]] = [n[i], n[i - 1]];
                  setL(n);
                }}
              >
                <ArrowUp className="size-4" />
              </button>
              <button
                type="button"
                className="grid size-9 place-items-center text-[#B3261E]"
                aria-label="Remove photo"
                onClick={() => setL(l.filter((_, j) => j !== i))}
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
      {err && <p className="mt-2 text-sm text-[#B3261E]">{err}</p>}
      <div className="mt-3 flex gap-2">
        <label className="btn btn-outline cursor-pointer">
          <Plus className="size-4" />
          {busy ? "Uploading…" : "Upload photos"}
          <input
            type="file"
            multiple
            hidden
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={async (e) => {
              setB(true);
              setErr("");
              const n = [...l];
              for (const f of [...(e.target.files ?? [])].slice(0, 30 - n.length)) {
                const r = await upload(f).catch(() => ({ error: "An upload did not finish." }));
                if ("url" in r) n.push({ url: r.url, alt: "" });
                else setErr(r.error);
              }
              setL(n);
              setB(false);
            }}
          />
        </label>
        <Act primary done="Photos saved" run={() => saveGallery(biz, l)}>
          Save photos
        </Act>
      </div>
    </Card>
  );
}
export function LocationsEditor({ biz, items }: { biz: string; items: Loc[] }) {
  const b = {
      label: "",
      address: "",
      city: "Katy",
      zip_code: "",
      latitude: "",
      longitude: "",
      phone: "",
      is_primary: false,
    },
    [l, setL] = useState(() =>
      items.length
        ? items.map((x) => ({
            id: x.id as string | undefined,
            label: x.label ?? "",
            address: x.address ?? "",
            city: x.city ?? "Katy",
            zip_code: x.zip_code ?? "",
            latitude: String(x.latitude ?? ""),
            longitude: String(x.longitude ?? ""),
            phone: x.phone ?? "",
            is_primary: x.is_primary,
          }))
        : [{ ...b, id: undefined as string | undefined, is_primary: true }],
    ),
    set = (i: number, y: object) => setL(l.map((x, j) => (j === i ? { ...x, ...y } : x)));
  return (
    <Card title="Locations">
      <div className="space-y-3">
        {l.map((x, i) => (
          <div key={x.id ?? i} className="grid gap-2 rounded-lg bg-muted p-3 sm:grid-cols-4">
            {(
              [
                ["label", "Label, such as Fry Road"],
                ["address", "Street address"],
                ["city", "City"],
                ["zip_code", "ZIP code"],
                ["latitude", "Latitude"],
                ["longitude", "Longitude"],
                ["phone", "Phone"],
              ] as const
            ).map(([k, p]) => (
              <input
                key={k}
                className="field"
                aria-label={p}
                placeholder={p}
                value={x[k]}
                onChange={(e) => set(i, { [k]: e.target.value })}
              />
            ))}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="prim"
                  checked={x.is_primary}
                  onChange={() => setL(l.map((y, j) => ({ ...y, is_primary: j === i })))}
                />
                Main
              </label>
              <span className="flex">
                <button
                  type="button"
                  className="chip"
                  onClick={async () => {
                    const r = await fetch(
                        `/api/geocode/?q=${encodeURIComponent(`${x.address}, ${x.city}, TX ${x.zip_code}`)}`,
                      ),
                      d = await r.json();
                    if (r.ok)
                      set(i, { latitude: String(d.lat), longitude: String(d.lng), zip_code: x.zip_code || d.zip });
                    else alert(d.error);
                  }}
                >
                  Find on map
                </button>
                <button
                  type="button"
                  aria-label="Remove location"
                  className="grid size-9 place-items-center text-[#B3261E]"
                  onClick={() => setL(l.filter((_, j) => j !== i))}
                >
                  <Trash2 className="size-4" />
                </button>
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <button type="button" className="btn btn-outline" onClick={() => setL([...l, { ...b, id: undefined }])}>
          <Plus className="size-4" />
          Add location
        </button>
        <Act primary done="Locations saved" run={() => saveLocations(biz, l)}>
          Save locations
        </Act>
      </div>
    </Card>
  );
}
export function CategoriesEditor({
  biz,
  all,
  on,
  main,
}: {
  biz: string;
  all: { id: string; name: string; section: string }[];
  on: string[];
  main: string | null;
}) {
  const [s, setS] = useState(on);
  return (
    <Card title="Additional categories">
      {["directory", "restaurants", "shopping"].map((g) => (
        <details
          key={g}
          className="border-b border-border py-2"
          open={all.some((c) => c.section === g && s.includes(c.id))}
        >
          <summary className="font-semibold text-navy capitalize">{g}</summary>
          <div className="mt-2 flex flex-wrap gap-2">
            {all
              .filter((c) => c.section === g)
              .map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="chip"
                  disabled={c.id === main}
                  aria-pressed={s.includes(c.id)}
                  onClick={() => setS(s.includes(c.id) ? s.filter((x) => x !== c.id) : [...s, c.id])}
                >
                  {c.name}
                </button>
              ))}
          </div>
        </details>
      ))}
      <div className="mt-3">
        <Act primary done="Categories saved" run={() => saveCategories(biz, s)}>
          Save categories
        </Act>
      </div>
    </Card>
  );
}
export function OwnersPanel({ biz, owners }: { biz: string; owners: { email: string; name: string }[] }) {
  const [e, setE] = useState("");
  return (
    <Card title="Owners">
      {owners.length ? (
        <ul className="mb-3 divide-y divide-border">
          {owners.map((o) => (
            <li key={o.email} className="flex items-center justify-between py-2 text-sm">
              <span>
                <strong>{o.name}</strong> ({o.email})
              </span>
              <Act
                small
                danger
                confirm={`Remove ${o.email} from this listing?`}
                run={() => setOwner(biz, o.email, false)}
              >
                Remove
              </Act>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-3 text-sm text-muted-foreground">Nobody manages this listing yet.</p>
      )}
      <div className="flex gap-2">
        <input
          className="field"
          type="email"
          aria-label="Owner’s email"
          placeholder="Owner’s account email"
          value={e}
          onChange={(x) => setE(x.target.value)}
        />
        <Act
          run={async () => {
            const r = await setOwner(biz, e, true);
            if (r.ok) setE("");
            return r;
          }}
        >
          Assign owner
        </Act>
      </div>
    </Card>
  );
}
export function MergePanel({ biz, name }: { biz: string; name: string }) {
  const [q, setQ] = useState(name),
    [r, setR] = useState<{ id: string; name: string; sub: string | null }[] | null>(null);
  return (
    <Card title="Merge a duplicate">
      <p className="mb-3 text-sm">
        Find the duplicate. Its reviews, photos, owners and statistics move here, its page redirects here, and the
        duplicate is deleted.
      </p>
      <div className="flex gap-2">
        <input className="field" aria-label="Duplicate name" value={q} onChange={(e) => setQ(e.target.value)} />
        <button
          type="button"
          className="btn btn-outline"
          onClick={async () => setR((await findBusinesses(q)).filter((x) => x.id !== biz))}
        >
          Find
        </button>
      </div>
      {r && (
        <ul className="mt-3 divide-y divide-border">
          {r.map((x) => (
            <li key={x.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span>
                <strong>{x.name}</strong>, {x.sub}
              </span>
              <Act
                small
                danger
                done="Merged"
                confirm={`Merge “${x.name}” (${x.sub}) into this listing? This cannot be undone.`}
                run={() => mergeBusinesses(biz, x.id)}
              >
                Merge into this
              </Act>
            </li>
          ))}
          {!r.length && <li className="py-2 text-sm">No other listing has that name.</li>}
        </ul>
      )}
    </Card>
  );
}
