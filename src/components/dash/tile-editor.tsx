"use client";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Icon, ICON_NAMES } from "@/components/site/icon";
import { TILES } from "@/lib/nav";
import type { Tile } from "@/lib/types";
/** Adds, removes, renames and reorders the homepage category tiles. */
export function TileEditor({
  value,
  onChange,
}: {
  value: Tile[] | null | undefined;
  onChange: (t: Tile[] | null) => void;
}) {
  const list = value ?? TILES,
    set = (i: number, x: Partial<Tile>) => onChange(list.map((t, k) => (k === i ? { ...t, ...x } : t))),
    move = (i: number, d: number) => {
      const l = [...list];
      [l[i], l[i + d]] = [l[i + d], l[i]];
      onChange(l);
    };
  return (
    <div>
      <p className="text-sm font-semibold text-navy">Category tiles</p>
      <ul className="mt-2 space-y-2">
        {list.map((t, i) => (
          <li key={i} className="flex flex-wrap items-center gap-2 rounded-2xl bg-muted p-2">
            <span className="grid size-10 place-items-center rounded-full bg-white text-primary">
              <Icon name={t.icon} />
            </span>
            <select
              aria-label={`Icon for tile ${i + 1}`}
              className="field !h-10 !w-40"
              value={t.icon}
              onChange={(e) => set(i, { icon: e.target.value })}
            >
              {ICON_NAMES.map((n) => (
                <option key={n} value={n}>
                  {n.replace(/([a-z])([A-Z])/g, "$1 $2")}
                </option>
              ))}
            </select>
            <input
              aria-label={`Name of tile ${i + 1}`}
              className="field !h-10 min-w-32 flex-1"
              maxLength={40}
              value={t.label}
              onChange={(e) => set(i, { label: e.target.value })}
            />
            <input
              aria-label={`Address of tile ${i + 1}`}
              className="field !h-10 min-w-40 flex-1"
              placeholder="/things-to-do/parks/"
              value={t.href}
              onChange={(e) => set(i, { href: e.target.value.trim() })}
            />
            <span className="flex">
              <button
                type="button"
                className="icon-btn"
                aria-label={`Move ${t.label} up`}
                disabled={!i}
                onClick={() => move(i, -1)}
              >
                <ArrowUp className="size-4" />
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Move ${t.label} down`}
                disabled={i === list.length - 1}
                onClick={() => move(i, 1)}
              >
                <ArrowDown className="size-4" />
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Remove ${t.label}`}
                onClick={() => onChange(list.filter((_, k) => k !== i))}
              >
                <Trash2 className="size-4" />
              </button>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-outline"
          disabled={list.length >= 18}
          onClick={() => onChange([...list, { label: "", href: "/", icon: "MapPin" }])}
        >
          <Plus className="size-4" aria-hidden />
          Add tile
        </button>
        {value && (
          <button type="button" className="btn btn-outline" onClick={() => onChange(null)}>
            Use the original 12
          </button>
        )}
      </div>
    </div>
  );
}
