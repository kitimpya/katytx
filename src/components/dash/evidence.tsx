"use client";
import { evidenceUrl } from "@/app/actions/admin";
export const Evidence = ({ paths }: { paths: string[] }) => (
  <span className="flex flex-wrap gap-2">
    {paths.map((p, i) => (
      <button
        key={p}
        type="button"
        className="chip"
        onClick={async () => {
          const w = window.open("about:blank"),
            u = await evidenceUrl(p);
          if (u && w) w.location.href = u;
          else {
            w?.close();
            alert("The file could not be opened.");
          }
        }}
      >
        Open document {i + 1}
      </button>
    ))}
  </span>
);
