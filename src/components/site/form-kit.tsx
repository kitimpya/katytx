"use client";
import Link from "next/link";
import { useState } from "react";
import { useForm, type FieldValues, type RegisterOptions } from "react-hook-form";
import type { Result } from "@/lib/validate";
export type FieldDef = {
  name: string;
  label: string;
  type?:
    | "text"
    | "email"
    | "tel"
    | "url"
    | "textarea"
    | "select"
    | "datetime-local"
    | "checkbox"
    | "date"
    | "number"
    | "password";
  required?: boolean;
  hint?: string;
  options?: { value: string; label: string; group?: string }[];
  rows?: number;
  half?: boolean;
  auto?: string;
  opts?: RegisterOptions;
};
/** Shared form: labels, inline errors, server validation and a honeypot. */
export function Form({
  fields,
  submit,
  action,
  done,
  defaults,
  start,
  children,
}: {
  fields: FieldDef[];
  submit: string;
  action: (v: Record<string, unknown>) => Promise<Result>;
  done: React.ReactNode;
  defaults?: FieldValues;
  start: number;
  children?: React.ReactNode;
}) {
  const {
      register,
      handleSubmit,
      setError,
      reset,
      formState: { errors, isSubmitting },
    } = useForm({ defaultValues: defaults }),
    [res, setRes] = useState<Result | null>(null),
    [sent, setSent] = useState<Record<string, unknown>>({});
  const run = async (v: Record<string, unknown>) => {
    setSent(v);
    try {
      const r = await action({ ...v, elapsed: since(start) });
      setRes(r);
      Object.entries(r.errors ?? {}).forEach(([k, m]) => setError(k, { message: m }, { shouldFocus: true }));
      if (r.ok) reset(defaults);
    } catch {
      setRes({ ok: false, message: "The connection dropped. Check your internet and try again." });
    }
  };
  if (res?.ok)
    return (
      <div
        role="status"
        className="rounded-xl border-2 border-teal bg-white p-6 [&_a]:font-semibold [&_a]:text-primary [&_a]:underline"
      >
        {res.message ? <p className="font-semibold text-navy">{res.message}</p> : done}
      </div>
    );
  return (
    <form noValidate onSubmit={handleSubmit(run)} className="panel grid gap-4 p-5 sm:grid-cols-2 sm:p-7">
      {fields.map((f) => {
        const e = errors[f.name]?.message as string | undefined,
          id = "f-" + f.name,
          a = {
            id,
            "aria-invalid": !!e,
            "aria-describedby": e ? id + "e" : f.hint ? id + "h" : undefined,
            ...register(f.name, {
              ...(f.required ? { required: `${f.label} is required.` } : {}),
              ...f.opts,
            } as RegisterOptions),
          };
        if (f.type === "checkbox")
          return (
            <label
              key={f.name}
              htmlFor={id}
              className="flex min-h-11 items-center gap-2.5 text-sm font-medium sm:col-span-2"
            >
              <input type="checkbox" className="size-5 accent-[#1565C0]" {...a} />
              {f.label}
            </label>
          );
        return (
          <div key={f.name} className={f.half ? "" : "sm:col-span-2"}>
            <label htmlFor={id} className="text-sm font-semibold text-navy">
              {f.label}
              {!f.required && <span className="font-normal text-muted-foreground"> (optional)</span>}
            </label>
            {f.type === "textarea" ? (
              <textarea rows={f.rows ?? 5} className="field mt-1" {...a} />
            ) : f.type === "select" ? (
              <select className="field mt-1" {...a}>
                <option value="">Choose one</option>
                {groups(f.options ?? []).map(([g, o]) =>
                  g ? (
                    <optgroup key={g} label={g[0].toUpperCase() + g.slice(1)}>
                      {o.map((x) => (
                        <option key={x.value} value={x.value}>
                          {x.label}
                        </option>
                      ))}
                    </optgroup>
                  ) : (
                    o.map((x) => (
                      <option key={x.value} value={x.value}>
                        {x.label}
                      </option>
                    ))
                  ),
                )}
              </select>
            ) : (
              <input type={f.type ?? "text"} autoComplete={f.auto} className="field mt-1" {...a} />
            )}
            {f.hint && !e && (
              <p id={id + "h"} className="mt-1 text-sm text-muted-foreground">
                {f.hint}
              </p>
            )}
            {e && (
              <p id={id + "e"} className="mt-1 text-sm font-medium text-[#B3261E]">
                {e}
              </p>
            )}
          </div>
        );
      })}
      <div aria-hidden className="absolute -left-[9999px]">
        <label>
          Leave this empty
          <input tabIndex={-1} autoComplete="off" {...register("company_url")} />
        </label>
      </div>
      {children}
      <div className="sm:col-span-2">
        {res && !res.ok && (
          <div role="alert" className="mb-4 rounded-lg bg-[#FDECEA] px-4 py-3 text-sm text-[#8C1D18]">
            <p>{res.message ?? "Check the highlighted fields."}</p>
            {res.matches && (
              <>
                <ul className="mt-2 list-disc pl-5">
                  {res.matches.map((m) => (
                    <li key={m.slug}>
                      <Link className="font-semibold underline" href={`/business/${m.slug}/`}>
                        {m.name}
                      </Link>
                      {m.address && `, ${m.address}`}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="btn btn-outline mt-3"
                  onClick={() => run({ ...sent, confirmed: true })}
                >
                  Not listed. Submit anyway
                </button>
              </>
            )}
          </div>
        )}
        <button className="btn btn-primary min-w-36" disabled={isSubmitting}>
          {isSubmitting ? "Sending…" : submit}
        </button>
      </div>
    </form>
  );
}
const since = (t: number) => Date.now() - t;
const groups = (o: NonNullable<FieldDef["options"]>) => {
  const m = new Map<string, typeof o>();
  for (const x of o) m.set(x.group ?? "", [...(m.get(x.group ?? "") ?? []), x]);
  return [...m];
};
