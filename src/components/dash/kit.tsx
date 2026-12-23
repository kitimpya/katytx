import { Check, type LucideIcon } from "lucide-react";
import Link from "@/components/dash/link";
export const Head = ({
  title,
  sub,
  children,
}: {
  title: string;
  sub?: React.ReactNode;
  children?: React.ReactNode;
}) => (
  <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
    <div>
      <h1>{title}</h1>
      {sub && <p className="mt-1 max-w-2xl text-muted-foreground">{sub}</p>}
    </div>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div>
);
/** One figure. Put several in <Figures> to show them as a single row. "bars" adds a small chart of real values. */
export function Stat({
  label,
  value,
  href,
  delta,
  hint,
  icon: I,
  bars,
}: {
  label: string;
  value: React.ReactNode;
  href?: string;
  delta?: number | null;
  hint?: React.ReactNode;
  icon?: LucideIcon;
  bars?: number[];
}) {
  const max = Math.max(1, ...(bars ?? [])),
    c = (
      <>
        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          {I && <I className="size-4 shrink-0" aria-hidden />}
          {label}
        </p>
        <div className="mt-1.5 flex items-end justify-between gap-3">
          <p className="text-[1.75rem] leading-9 font-bold tracking-[-0.03em] text-navy tabular-nums">{value}</p>
          {bars && bars.some(Boolean) && (
            <span className="flex h-7 items-end gap-[3px] pb-1" aria-hidden>
              {bars.map((n, k) => (
                <span
                  key={k}
                  className={`w-1.5 rounded-[2px] ${k === bars.length - 1 ? "bg-primary" : "bg-[#D5D5DB]"}`}
                  style={{ height: `${Math.max(10, (100 * n) / max)}%` }}
                />
              ))}
            </span>
          )}
        </div>
        {(delta != null || hint) && (
          <p className="mt-1 truncate text-[0.8125rem] text-muted-foreground">
            {delta != null && (
              <span className={`font-semibold ${delta >= 0 ? "text-ok" : "text-[#B3261E]"}`}>
                {delta >= 0 ? "Up" : "Down"} {Math.abs(delta).toFixed(0)}%{hint ? ", " : ""}
              </span>
            )}
            {hint}
          </p>
        )}
      </>
    ),
    cls = "panel stat block min-w-0 px-5 py-4";
  return href ? (
    <Link href={href} className={cls}>
      {c}
    </Link>
  ) : (
    <div className={cls}>{c}</div>
  );
}
/** Figures side by side in one card, split by thin lines. */
export const Figures = ({ children }: { children: React.ReactNode }) => (
  <div className="panel grid grid-cols-2 gap-px overflow-hidden !bg-border lg:grid-cols-4 [&_.stat]:rounded-none [&_.stat]:border-0 [&_a.stat:hover]:bg-[#FAFAFB]">
    {children}
  </div>
);
/** Checklist with one bar for the whole list. A step is done, next (the first one not done) or still to come. */
export function Steps({
  title,
  steps,
}: {
  title: string;
  steps: { label: string; sub: string; done: boolean; href: string; icon: LucideIcon }[];
}) {
  const now = steps.findIndex((s) => !s.done),
    n = steps.filter((s) => s.done).length;
  return (
    <section className="panel min-w-0 p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base">{title}</h2>
        <p className="text-sm text-muted-foreground tabular-nums">
          {n} of {steps.length} done
        </p>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className="h-full rounded-full bg-ok" style={{ width: `${(100 * n) / steps.length}%` }} />
      </div>
      <ul className="mt-4 grid gap-1 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s.label}>
            <Link href={s.href} className="flex items-start gap-3 rounded-lg p-2 hover:bg-muted">
              <span
                className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${s.done ? "bg-ok text-white" : i === now ? "bg-primary text-white" : "bg-muted text-muted-foreground"}`}
              >
                {s.done ? <Check className="size-3.5" aria-hidden /> : <s.icon className="size-3.5" aria-hidden />}
              </span>
              <span className="min-w-0 text-sm">
                <span className="block font-semibold text-navy">
                  {s.label}
                  <span className="sr-only">{s.done ? ", done" : i === now ? ", next" : ", not done"}</span>
                </span>
                <span className="block text-muted-foreground">{s.sub}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
/** The top of a dashboard: a picture, a name, one line about it, and what to do next. */
export const Hero = ({
  image,
  title,
  line,
  children,
}: {
  image: React.ReactNode;
  title: string;
  line: React.ReactNode;
  children: React.ReactNode;
}) => (
  <section className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-4">
    <div className="grid h-16 w-24 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-white">
      {image}
    </div>
    <div className="min-w-0 flex-1 basis-64">
      <h1 className="break-words">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{line}</p>
    </div>
    <div className="flex flex-wrap gap-2">{children}</div>
  </section>
);
const TONE: Record<string, string> = {
  published: "bg-[#E5F3E9] text-ok",
  approved: "bg-[#E5F3E9] text-ok",
  active: "bg-[#E5F3E9] text-ok",
  completed: "bg-[#E5F3E9] text-ok",
  resolved: "bg-[#E5F3E9] text-ok",
  pending: "bg-[#FFF1D0] text-[#6B4700]",
  more_info: "bg-[#FFF1D0] text-[#6B4700]",
  new: "bg-[#FFF1D0] text-[#6B4700]",
  running: "bg-[#FFF1D0] text-[#6B4700]",
  rejected: "bg-[#FDECEA] text-[#8C1D18]",
  spam: "bg-[#FDECEA] text-[#8C1D18]",
  suspended: "bg-[#FDECEA] text-[#8C1D18]",
};
export const Pill = ({ s }: { s: string }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold whitespace-nowrap before:size-1.5 before:rounded-full before:bg-current ${TONE[s] ?? "bg-muted text-navy"}`}
  >
    {s === "more_info" ? "Needs information" : s[0].toUpperCase() + s.slice(1).replace(/_/g, " ")}
  </span>
);
export const Card = ({
  title,
  children,
  action,
}: {
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) => (
  <section className="panel min-w-0 p-5">
    {title && (
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base">{title}</h2>
        {action}
      </div>
    )}
    {children}
  </section>
);
export const None = ({ children }: { children: React.ReactNode }) => (
  <p className="panel px-6 py-10 text-center text-muted-foreground [&_a]:font-semibold [&_a]:text-primary [&_a]:underline">
    {children}
  </p>
);
export const Bad = ({ m }: { m: string }) => (
  <p role="alert" className="rounded-lg bg-[#FDECEA] px-4 py-3 text-sm text-[#8C1D18]">
    {m}
  </p>
);
