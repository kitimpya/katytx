"use client";
import Link from "@/components/dash/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { createCollection, deleteCollection, moveFavorite, removeFavorite } from "@/app/actions/member";
import { Act } from "./action";
import { None } from "./kit";
type F = { id: string; name: string; href: string; sub: string; collection_id?: string | null };
export function Favorites({ items, cols }: { items: F[]; cols: { id: string; name: string }[] }) {
  const [c, setC] = useState(""),
    [n, setN] = useState(""),
    r = useRouter(),
    l = items.filter((x) => !c || x.collection_id === c);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button type="button" className="chip" aria-pressed={!c} onClick={() => setC("")}>
          All ({items.length})
        </button>
        {cols.map((x) => (
          <button key={x.id} type="button" className="chip" aria-pressed={c === x.id} onClick={() => setC(x.id)}>
            {x.name} ({items.filter((i) => i.collection_id === x.id).length})
          </button>
        ))}
        <form
          className="ml-auto flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const x = await createCollection(n);
            if (x.ok) {
              setN("");
              toast.success("Collection created");
              r.refresh();
            } else toast.error(x.message);
          }}
        >
          <input
            className="field !w-44"
            value={n}
            onChange={(e) => setN(e.target.value)}
            aria-label="New collection name"
            placeholder="New collection"
          />
          <button className="btn btn-outline">Create</button>
        </form>
      </div>
      {l.length ? (
        <ul className="panel divide-y divide-border">
          {l.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
              <div>
                <Link className="font-bold text-primary" href={x.href}>
                  {x.name}
                </Link>
                <p className="text-sm text-muted-foreground">{x.sub}</p>
              </div>
              <div className="flex gap-2">
                {cols.length > 0 && (
                  <select
                    aria-label={`Collection for ${x.name}`}
                    className="field !h-9 !w-auto"
                    value={x.collection_id ?? ""}
                    onChange={async (e) => {
                      const y = await moveFavorite(x.id, e.target.value || null);
                      if (y.ok) r.refresh();
                      else toast.error(y.message);
                    }}
                  >
                    <option value="">No collection</option>
                    {cols.map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.name}
                      </option>
                    ))}
                  </select>
                )}
                <Act small done="Removed" run={() => removeFavorite(x.id)}>
                  Remove
                </Act>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <None>
          {c ? (
            "This collection is empty."
          ) : (
            <>
              Nothing saved yet. Tap the heart on any place or event.{" "}
              <Link href="/directory/">Browse the directory</Link>
            </>
          )}
        </None>
      )}
      {c && (
        <div className="mt-4">
          <Act
            danger
            small
            confirm="Delete this collection? The saved places stay in All."
            done="Collection deleted"
            run={async () => {
              const x = await deleteCollection(c);
              if (x.ok) setC("");
              return x;
            }}
          >
            Delete this collection
          </Act>
        </div>
      )}
    </div>
  );
}
