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
/** Figure card. "tone" gives it one of the brand colors; "bars" adds a small chart of real values. */
export function Stat({
  label,
  value,
  href,
  delta,
  hint,
  icon: I,
  tone = "white",
  bars,
}: {
  label: string;
  value: React.ReactNode;
  href?: string;
  delta?: number | null;
  hint?: React.ReactNode;
  icon?: LucideIcon;
  tone?: "white" | "cream" | "dark" | "tint";
  bars?: number[];
}) {
  const dark = tone === "dark",
    bg = { white: "", cream: "!bg-cream", dark: "!bg-navy", tint: "!bg-tint" }[tone],
    soft = dark ? "text-[#FFB9B6]" : tone === "white" ? "text-muted-foreground" : "text-[#45433F]",
    max = Math.max(1, ...(bars ?? [])),
    c = (
      <>
        <div className="flex min-h-10 items-center justify-between gap-2">
          <p className={`text-sm font-medium ${soft}`}>{label}</p>
          {I && (
            <span
              className={`grid size-10 shrink-0 place-items-center rounded-full ${dark ? "bg-tint text-navy" : tone === "white" ? "bg-muted text-navy" : "bg-white text-navy"}`}
            >
              <I className="size-[1.1rem]" aria-hidden />
            </span>
          )}
        </div>
        <div className="mt-2 flex items-end justify-between gap-3">
          <p
            className={`text-3xl font-medium tracking-[-0.04em] tabular-nums sm:text-[2.1rem] sm:leading-none ${dark ? "text-white" : "text-navy"}`}
          >
            {value}
          </p>
          {bars && bars.some(Boolean) && (
            <span className="flex h-8 items-end gap-1" aria-hidden>
              {bars.map((n, k) => (
                <span
                  key={k}
                  className={`w-1.5 rounded-full ${k === bars.length - 1 ? "bg-primary" : "bg-tint"}`}
                  style={{ height: `${Math.max(12, (100 * n) / max)}%` }}
                />
              ))}
            </span>
          )}
        </div>
        {(delta != null || hint) && (
          <p className={`mt-2 text-xs font-medium ${dark ? "text-[#E6E2DB]" : "text-[#45433F]"}`}>
            {delta != null && (
              <span className={dark ? "" : delta >= 0 ? "text-ok" : "text-[#B3261E]"}>
                {delta >= 0 ? "↑ Up" : "↓ Down"} {Math.abs(delta).toFixed(0)}%{hint ? ". " : ""}
              </span>
            )}
            {hint}
          </p>
        )}
      </>
    ),
    cls = `panel block min-w-0 p-5 ${bg}`;
  return href ? (
    <Link href={href} className={cls}>
      {c}
    </Link>
  ) : (
    <div className={cls}>{c}</div>
  );
}
/** Progress track. A step is done, current (the first one not done) or still to come. */
export function Steps({
  title,
  tag,
  side,
  steps,
}: {
  title: string;
  tag?: string;
  side?: string;
  steps: { label: string; sub: string; done: boolean; href: string; icon: LucideIcon }[];
}) {
  const now = steps.findIndex((s) => !s.done);
  return (
    <section className="panel min-w-0 p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl">{title}</h2>
        {tag && <span className="rounded-full bg-tint px-3 py-1 text-xs font-semibold text-deep">{tag}</span>}
        {side && <p className="ml-auto text-sm font-medium text-muted-foreground">{side}</p>}
      </div>
      <ol className="relative mt-5 flex overflow-x-auto pb-1">
        {steps.map((s, i) => {
          const here = i === now;
          return (
            <li key={s.label} className="min-w-28 flex-1">
              <Link href={s.href} className="group block pr-3">
                <span className="flex items-center">
                  <span
                    className={`grid size-10 shrink-0 place-items-center rounded-full ${s.done ? "bg-[#BFE3C8] text-[#0E4423]" : here ? "bg-navy text-white ring-4 ring-tint" : "bg-muted text-muted-foreground"}`}
                  >
                    {s.done ? (
                      <Check className="size-5" aria-hidden />
                    ) : (
                      <s.icon className="size-[1.1rem]" aria-hidden />
                    )}
                  </span>
                  {i < steps.length - 1 && (
                    <span
                      className={`-mr-3 h-0.5 flex-1 ${s.done ? "bg-[#9BD0A9]" : here ? "bg-tint" : "bg-border"}`}
                    />
                  )}
                </span>
                <span className="mt-2.5 block text-sm font-semibold text-navy group-hover:underline">
                  {s.label}
                  <span className="sr-only">{s.done ? ", done" : here ? ", next" : ", not done"}</span>
                </span>
                <span className={`block text-xs ${here ? "font-semibold text-primary" : "text-muted-foreground"}`}>
                  {s.sub}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
/** The large colored card at the top of a dashboard. */
export const Hero = ({
  image,
  tags,
  first,
  second,
  line,
  children,
}: {
  image: React.ReactNode;
  tags: string[];
  first: string;
  second: string;
  line: string;
  children: React.ReactNode;
}) => (
  <section className="flex min-w-0 flex-col gap-5 rounded-[1.75rem] bg-tint p-4 sm:flex-row sm:p-5">
    <div className="grid min-h-44 shrink-0 place-items-center overflow-hidden rounded-3xl bg-white sm:w-44">
      {image}
    </div>
    <div className="flex min-w-0 flex-1 flex-col">
      <p className="flex flex-wrap gap-2 text-xs font-semibold">
        {tags.map((t, i) => (
          <span key={t} className={`rounded-full px-3 py-1.5 ${i ? "bg-white text-navy" : "bg-navy text-white"}`}>
            {t}
          </span>
        ))}
      </p>
      <h1 className="mt-4 break-words">
        <span className="block text-3xl sm:text-4xl">{first}</span>
        <span className="mt-1 inline-block max-w-full rounded-full bg-white px-4 py-1 text-3xl text-primary sm:text-4xl">
          {second}
        </span>
      </h1>
      <p className="mt-3 text-sm font-medium text-[#45433F]">{line}</p>
      <div className="mt-auto flex flex-wrap gap-2 pt-5">{children}</div>
    </div>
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
    className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${TONE[s] ?? "bg-muted text-navy"}`}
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
  <section className="panel min-w-0 p-5 sm:p-6">
    {title && (
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-xl">{title}</h2>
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
