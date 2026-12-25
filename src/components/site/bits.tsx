import Link from "next/link";
import { BadgeCheck, ChevronRight, House, Star } from "lucide-react";
import { fmtDate, host, safeUrl } from "@/lib/format";
import { JsonLd, abs } from "@/lib/seo";
import type { Faq, Source } from "@/lib/types";
export type Crumb = { label: string; href: string };
/** The path to this page, in one rounded bar. A phone shows home, the page above and this page, on one line. */
export function Crumbs({ items, dark }: { items: Crumb[]; dark?: boolean }) {
  const all = [{ label: "Home", href: "/" }, ...items];
  return (
    <>
      <nav aria-label="Breadcrumb" className="flex">
        <ol
          className={`inline-flex max-w-full items-center rounded-full border p-1 text-sm ${
            dark ? "mx-auto border-white/20 bg-white/10 text-white" : "border-border bg-background text-[#45433F]"
          }`}
        >
          {all.map((c, i) => {
            const last = i === all.length - 1;
            return (
              <li
                key={c.href}
                className={`items-center ${i && i < all.length - 2 ? "hidden shrink-0 sm:flex" : "flex"} ${i ? "min-w-0" : "shrink-0"}`}
              >
                {i > 0 && (
                  <ChevronRight
                    className={`size-4 shrink-0 ${dark ? "text-white/60" : "text-primary/60"}`}
                    aria-hidden
                  />
                )}
                {last ? (
                  <span
                    aria-current="page"
                    className={`truncate rounded-full px-3 py-1.5 font-semibold ${
                      dark ? "bg-white text-navy" : "bg-accent text-navy"
                    }`}
                  >
                    {c.label}
                  </span>
                ) : (
                  <Link
                    href={c.href}
                    className={`flex min-w-0 items-center gap-1.5 rounded-full py-1.5 font-medium whitespace-nowrap transition-colors ${
                      i ? "px-2 sm:px-3" : "px-3"
                    } ${dark ? "hover:bg-white/15" : "hover:bg-accent hover:text-primary"}`}
                  >
                    {i === 0 && <House className={`size-4 ${dark ? "" : "text-primary"}`} aria-hidden />}
                    <span className={i === 0 ? "sr-only sm:not-sr-only" : "truncate"}>{c.label}</span>
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <JsonLd
        data={{
          "@type": "BreadcrumbList",
          itemListElement: all.map((c, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: c.label,
            item: abs(c.href),
          })),
        }}
      />
    </>
  );
}
export function PageHead({
  crumbs,
  h1,
  intro,
  children,
}: {
  crumbs: Crumb[];
  h1: string;
  intro?: string | null;
  children?: React.ReactNode;
}) {
  return (
    <div className="border-b border-border bg-white">
      <div className="wrap py-6 sm:py-8">
        <Crumbs items={crumbs} />
        <h1 className="mt-3 max-w-4xl text-3xl font-extrabold sm:text-[2.6rem] sm:leading-[1.12]">{h1}</h1>
        {intro && <p className="mt-3 max-w-[70ch] text-lg leading-7 text-[#45433F]">{intro}</p>}
        {children}
      </div>
    </div>
  );
}
export const Html = ({ html }: { html?: string | null }) =>
  html ? <div className="prose-ekt overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} /> : null;
export function Faqs({
  items,
  vars,
  link,
}: {
  items?: Faq[];
  vars?: Record<string, string>;
  link?: (s: string) => string;
}) {
  if (!items?.length) return null;
  const f = (s: string) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => vars?.[k] ?? "");
  return (
    <section className="mt-12 max-w-3xl">
      <JsonLd
        data={{
          "@type": "FAQPage",
          mainEntity: items.map((x) => ({
            "@type": "Question",
            name: f(x.q),
            acceptedAnswer: { "@type": "Answer", text: f(x.a) },
          })),
        }}
      />
      <h2 className="text-2xl font-bold">Common questions</h2>
      <div className="panel mt-4 divide-y divide-border">
        {items.map((x) => (
          <details key={x.q} className="group px-5">
            <summary className="flex list-none items-center justify-between gap-4 py-4 font-semibold text-navy [&::-webkit-details-marker]:hidden">
              {f(x.q)}
              <ChevronRight className="size-5 shrink-0 transition-transform group-open:rotate-90" aria-hidden />
            </summary>
            {link ? (
              <p className="prose-links pb-5 leading-7" dangerouslySetInnerHTML={{ __html: link(f(x.a)) }} />
            ) : (
              <p className="pb-5 leading-7">{f(x.a)}</p>
            )}
          </details>
        ))}
      </div>
    </section>
  );
}
export function Sources({ items, checked }: { items?: Source[]; checked?: string | null }) {
  if (!items?.length && !checked) return null;
  return (
    <section className="mt-12 max-w-3xl border-t border-border pt-5 text-sm text-muted-foreground">
      {!!items?.length && (
        <>
          <h2 className="text-sm font-bold">Sources</h2>
          <ul className="mt-2 space-y-1">
            {items.map(
              (s) =>
                safeUrl(s.url) && (
                  <li key={s.url + s.title}>
                    <a href={s.url} rel="noopener" className="underline underline-offset-2 hover:text-primary">
                      {s.title}
                    </a>{" "}
                    ({host(s.url)})
                  </li>
                ),
            )}
          </ul>
        </>
      )}
      {checked && (
        <p className="mt-3">
          Last checked {fmtDate(checked)}.{" "}
          <Link href="/report-a-problem/" prefetch={false} className="underline">
            Report a mistake
          </Link>
        </p>
      )}
    </section>
  );
}
export function Stars({ avg, count }: { avg: number | null; count: number }) {
  if (!count || !avg) return null;
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <Star className="size-4 fill-amber text-amber" aria-hidden />
      <span className="font-semibold text-navy">{Number(avg).toFixed(1)}</span>
      <span className="text-muted-foreground">
        ({count} review{count > 1 ? "s" : ""})
      </span>
    </span>
  );
}
export const Verified = () => (
  <span
    className="inline-flex items-center gap-1 text-sm font-medium text-primary"
    title="We have verified this listing"
  >
    <BadgeCheck className="size-4" aria-hidden />
    Verified
  </span>
);
export function Section({
  title,
  href,
  more,
  children,
  className = "",
}: {
  title: string;
  href?: string;
  more?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`mt-14 ${className}`}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <h2 className="text-2xl font-bold sm:text-[1.7rem]">{title}</h2>
        {href && (
          <Link
            href={href}
            className="inline-flex items-center gap-1 py-1 text-sm font-semibold text-primary hover:underline"
          >
            {more ?? `See all: ${title}`}
            <ChevronRight className="size-4" aria-hidden />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="panel px-6 py-10 text-center">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mx-auto mt-2 max-w-md text-muted-foreground [&_a]:font-medium [&_a]:text-primary [&_a]:underline">
        {children}
      </div>
    </div>
  );
}
export function TileLink({
  href,
  icon,
  title,
  sub,
}: {
  href: string;
  icon?: React.ReactNode;
  title: string;
  sub?: string;
}) {
  return (
    <Link href={href} className="panel flex min-h-16 items-center gap-3 p-3.5 transition-colors hover:border-primary">
      {icon && (
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-teal-dark">{icon}</span>
      )}
      <span className="min-w-0">
        <span className="block leading-tight font-semibold text-navy">{title}</span>
        {sub && <span className="mt-0.5 block text-sm text-muted-foreground">{sub}</span>}
      </span>
    </Link>
  );
}
