"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Result } from "@/lib/validate";
/** A button that runs a server action, asks first when needed, and reports the result. */
export function Act({
  run,
  children,
  confirm,
  note,
  danger,
  primary,
  done,
  small,
  disabled,
}: {
  run: (note: string) => Promise<Result | void>;
  children: React.ReactNode;
  confirm?: string;
  note?: string;
  danger?: boolean;
  primary?: boolean;
  done?: string;
  small?: boolean;
  disabled?: boolean;
}) {
  const [busy, go] = useTransition(),
    [open, setOpen] = useState(false),
    [t, setT] = useState(""),
    router = useRouter();
  const exec = () =>
    go(async () => {
      try {
        const r = await run(t);
        if (r && !r.ok) {
          toast.error(r.message ?? "That did not work.");
          return;
        }
        setOpen(false);
        setT("");
        toast.success(done || (r && r.message) || "Saved");
        router.refresh();
      } catch (e) {
        if (String((e as { digest?: string })?.digest ?? "").startsWith("NEXT_")) throw e;
        toast.error("The connection dropped. Try again.");
      }
    });
  const cls = `btn ${small ? "!min-h-9 !px-3" : ""} ${danger ? "border border-[#E3B4B0] bg-white text-[#B3261E] hover:bg-[#FDECEA]" : primary ? "btn-primary" : "btn-outline"}`;
  return (
    <>
      <button
        type="button"
        className={cls}
        disabled={busy || disabled}
        onClick={() => (confirm || note ? setOpen(true) : exec())}
      >
        {busy && !open ? "Working…" : children}
      </button>
      {(confirm || note) && (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{children}</DialogTitle>
              <DialogDescription>{confirm ?? "Add a note. The person will see it."}</DialogDescription>
            </DialogHeader>
            {note && (
              <label className="text-sm font-semibold">
                {note}
                <textarea className="field mt-1" rows={4} value={t} onChange={(e) => setT(e.target.value)} />
              </label>
            )}
            <DialogFooter>
              <button type="button" className="btn btn-outline" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button
                type="button"
                className={`btn ${danger ? "bg-[#B3261E] text-white hover:bg-[#8C1D18]" : "btn-primary"}`}
                disabled={busy}
                onClick={exec}
              >
                {busy ? "Working…" : children}
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
