import Link from "next/link";
import { linkerFor, relatedLinks } from "@/lib/links";
import type { Faq } from "@/lib/types";
import { Faqs, Html, Section } from "./bits";
/** Automatic related links. See docs/INTERNAL-LINKS.md. */
export async function Related(p: Parameters<typeof relatedLinks>[0]) {
  const g = await relatedLinks(p);
  if (!g.length) return null;
  return (
    <Section title="Related pages">
      <div className="panel grid gap-x-10 gap-y-7 p-5 sm:grid-cols-2 sm:p-7 lg:grid-cols-3">
        {g.map((x) => (
          <div key={x.title}>
            <h3 className="font-bold">{x.title}</h3>
            <ul className="mt-2">
              {x.links.map((l) => (
                <li key={l.href}>
                  <Link
                    prefetch={false}
                    href={l.href}
                    className="inline-block py-1.5 leading-snug text-primary underline-offset-2 hover:underline"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  );
}
/** Page text with automatic links to our own pages. */
export async function LinkedHtml({ html, path }: { html?: string | null; path: string }) {
  return html ? <Html html={(await linkerFor(path))?.html(html) ?? html} /> : null;
}
/** Plain text, such as a business description, with automatic links. */
export async function LinkedText({ text, path, className }: { text: string; path: string; className?: string }) {
  const l = await linkerFor(path);
  return l ? (
    <p className={`${className ?? ""} prose-links`} dangerouslySetInnerHTML={{ __html: l.text(text) }} />
  ) : (
    <p className={className}>{text}</p>
  );
}
export async function LinkedFaqs({ path, ...p }: { items?: Faq[]; vars?: Record<string, string>; path: string }) {
  return <Faqs {...p} link={(await linkerFor(path))?.text} />;
}
