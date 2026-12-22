"use client";
import { useActionState } from "react";
import type { Result } from "@/lib/validate";
type F = { name: string; label: string; type: string; auto: string; hint?: string; numeric?: boolean };
export function AuthForm({
  action,
  fields,
  submit,
  next,
  notice,
}: {
  action: (s: Result | null, f: FormData) => Promise<Result>;
  fields: F[];
  submit: string;
  next?: string;
  notice?: string;
}) {
  const [r, go, busy] = useActionState(action, null);
  if (r?.ok)
    return (
      <p role="status" className="mt-6 rounded-xl border-2 border-teal bg-white p-5 font-semibold text-navy">
        {r.message}
      </p>
    );
  return (
    <form action={go} className="mt-6 space-y-4">
      {notice && !r && (
        <p role="alert" className="rounded-lg bg-[#FFF4DC] px-4 py-3 text-sm text-[#5C3A00]">
          {notice}
        </p>
      )}
      {next && <input type="hidden" name="next" value={next} />}
      {fields.map((f) => (
        <div key={f.name}>
          <label htmlFor={f.name} className="text-sm font-semibold text-navy">
            {f.label}
          </label>
          <input
            id={f.name}
            name={f.name}
            type={f.type}
            autoComplete={f.auto}
            inputMode={f.numeric ? "numeric" : undefined}
            required
            className="field mt-1 !h-12"
            aria-invalid={!!r?.errors?.[f.name]}
            aria-describedby={f.name + "h"}
          />
          <p
            id={f.name + "h"}
            className={`mt-1 text-sm ${r?.errors?.[f.name] ? "font-medium text-[#B3261E]" : "text-muted-foreground"}`}
          >
            {r?.errors?.[f.name] ?? f.hint}
          </p>
        </div>
      ))}
      <div aria-hidden className="absolute -left-[9999px]">
        <input name="company_url" tabIndex={-1} autoComplete="off" />
      </div>
      {r?.message && (
        <p role="alert" className="rounded-lg bg-[#FDECEA] px-4 py-3 text-sm text-[#8C1D18]">
          {r.message}
        </p>
      )}
      <button className="btn btn-primary !min-h-12 w-full" disabled={busy}>
        {busy ? "One moment…" : submit}
      </button>
    </form>
  );
}
