"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { deleteMedia, updateMedia } from "@/app/actions/admin";
import { Act } from "./action";
import { upload } from "./image-input";
type M = { id: string; url: string; alt: string | null; credit: string | null; bytes: number | null };
export function MediaUpload() {
  const r = useRouter(),
    [b, setB] = useState(false);
  return (
    <label className="btn btn-primary cursor-pointer">
      {b ? "Uploading…" : "Upload images"}
      <input
        type="file"
        multiple
        hidden
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={async (e) => {
          setB(true);
          let n = 0;
          for (const f of [...(e.target.files ?? [])]) {
            const x = await upload(f).catch(() => ({ error: "An upload did not finish." }));
            if ("url" in x) n++;
            else toast.error(x.error);
          }
          setB(false);
          if (n) toast.success(`${n} uploaded`);
          r.refresh();
        }}
      />
    </label>
  );
}
export function MediaCard({ m }: { m: M }) {
  const [alt, setA] = useState(m.alt ?? ""),
    [cr, setC] = useState(m.credit ?? "");
  return (
    <li className="panel overflow-hidden">
      <img src={m.url} alt={m.alt ?? ""} className="aspect-[4/3] w-full bg-muted object-cover" loading="lazy" />
      <div className="space-y-2 p-3">
        <input
          className="field"
          aria-label="Description"
          placeholder="Description (alt text)"
          value={alt}
          onChange={(e) => setA(e.target.value)}
        />
        <input
          className="field"
          aria-label="Credit"
          placeholder="Photo credit and license"
          value={cr}
          onChange={(e) => setC(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <Act small primary run={() => updateMedia(m.id, alt, cr)}>
            Save
          </Act>
          <button
            type="button"
            className="chip"
            onClick={() => {
              navigator.clipboard.writeText(m.url);
              toast.success("Address copied");
            }}
          >
            Copy address
          </button>
          <Act
            small
            danger
            confirm="Delete this image? Pages that use it will show a gap."
            done="Deleted"
            run={() => deleteMedia(m.id)}
          >
            Delete
          </Act>
        </div>
      </div>
    </li>
  );
}
