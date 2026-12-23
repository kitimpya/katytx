"use client";
import { ImageUp, X } from "lucide-react";
import { useState } from "react";
import { uploadImage, uploadImageLink } from "@/app/actions/shared";
export async function shrink(file: File, max = 2000): Promise<File> {
  try {
    if (file.type === "image/avif") return file;
    const b = await createImageBitmap(file),
      k = Math.min(1, max / Math.max(b.width, b.height)),
      c = document.createElement("canvas");
    c.width = Math.round(b.width * k);
    c.height = Math.round(b.height * k);
    c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height);
    const o = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.86));
    return o ? new File([o], "image.webp", { type: o.type }) : file;
  } catch {
    return file;
  }
}
export async function upload(file: File) {
  const f = new FormData();
  f.set("file", await shrink(file));
  return uploadImage(f);
}
export function ImageInput({
  value,
  onChange,
  label,
  allowUrl,
}: {
  value: string | null;
  onChange: (u: string | null) => void;
  label: string;
  allowUrl?: boolean;
}) {
  const [busy, setBusy] = useState(false),
    [err, setErr] = useState(""),
    [link, setLink] = useState("");
  const applyLink = async () => {
    const u = link.trim();
    if (!u || busy) return;
    setErr("");
    // Administrators may point at a picture that is already part of this website.
    if (allowUrl && u.startsWith("/")) {
      onChange(u);
      return setLink("");
    }
    setBusy(true);
    const r = await uploadImageLink(u).catch(() => ({ error: "The upload did not finish." }));
    setBusy(false);
    if ("url" in r) {
      onChange(r.url);
      setLink("");
    } else setErr(r.error);
  };
  return (
    <div>
      {value ? (
        <div className="relative inline-block">
          <img src={value} alt="" className="h-32 max-w-full rounded-lg border border-border object-cover" />{" "}
          <button
            type="button"
            aria-label={`Remove ${label}`}
            className="absolute -top-2 -right-2 grid size-8 place-items-center rounded-full bg-navy text-white"
            onClick={() => onChange(null)}
          >
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <label className="flex h-32 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-input bg-white text-sm hover:border-primary">
          <ImageUp className="size-6 text-primary" aria-hidden />
          <span className="font-semibold text-navy">{busy ? "Uploading…" : "Choose an image"}</span>
          <span className="text-muted-foreground">JPG, PNG or WebP</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="sr-only"
            aria-label={label}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setBusy(true);
              setErr("");
              const r = await upload(f).catch(() => ({ error: "The upload did not finish." }));
              setBusy(false);
              if ("url" in r) onChange(r.url);
              else setErr(r.error);
            }}
          />
        </label>
      )}
      <div className="mt-2 flex gap-2">
        <input
          type="text"
          inputMode="url"
          className="field min-w-0 flex-1"
          aria-label={`Link to a ${label}`}
          placeholder={value ? "Change it with a picture link" : "Or paste a picture link"}
          value={link}
          onChange={(e) => setLink(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void applyLink();
            }
          }}
        />
        <button type="button" className="btn btn-outline" disabled={busy || !link.trim()} onClick={applyLink}>
          {busy ? "Wait…" : "Use link"}
        </button>
      </div>
      {err && <p className="mt-1 text-sm text-[#B3261E]">{err}</p>}
    </div>
  );
}
