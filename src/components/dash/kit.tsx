import Link from "next/link";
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
      <h1 className="text-2xl font-extrabold sm:text-[1.75rem]">{title}</h1>
      {sub && <p className="mt-1 max-w-2xl text-muted-foreground">{sub}</p>}
    </div>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div>
);
export function Stat({
  label,
  value,
  href,
  delta,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  href?: string;
  delta?: number | null;
  hint?: string;
}) {
  const c = (
    <>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-navy tabular-nums">{value}</p>
      {delta != null && (
        <p className={`text-sm font-semibold ${delta >= 0 ? "text-teal-dark" : "text-[#B3261E]"}`}>
          {delta >= 0 ? "Up" : "Down"} {Math.abs(delta).toFixed(0)}%
        </p>
      )}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </>
  );
  return href ? (
    <Link href={href} className="panel block p-4 hover:border-primary">
      {c}
    </Link>
  ) : (
    <div className="panel p-4">{c}</div>
  );
}
const TONE: Record<string, string> = {
  published: "bg-accent text-teal-dark",
  approved: "bg-accent text-teal-dark",
  active: "bg-accent text-teal-dark",
  completed: "bg-accent text-teal-dark",
  resolved: "bg-accent text-teal-dark",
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
    className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold whitespace-nowrap ${TONE[s] ?? "bg-muted text-navy"}`}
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
        <h2 className="text-lg font-bold">{title}</h2>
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
