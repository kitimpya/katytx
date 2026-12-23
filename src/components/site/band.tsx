import type { Crumb } from "./bits";
import { JsonLd, abs } from "@/lib/seo";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
/** Dark page opening with the title in the middle. */
export function Band({ crumbs, children, tall }: { crumbs: Crumb[]; children: React.ReactNode; tall?: boolean }) {
  const all = [{ label: "Home", href: "/" }, ...crumbs];
  return (
    <div className="relative overflow-hidden bg-navy text-[#E6E2DB]">
      <svg
        viewBox="0 0 1200 60"
        preserveAspectRatio="none"
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-1.5 w-full text-primary"
      >
        <rect width="1200" height="60" fill="currentColor" />
      </svg>
      <div className={`wrap relative text-center ${tall ? "pt-8 pb-36 sm:pt-10 sm:pb-40" : "py-10 sm:py-14"}`}>
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center justify-center gap-1 text-sm">
            {all.map((c, i) => (
              <li key={c.href} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="size-3.5" aria-hidden />}
                {i < all.length - 1 ? (
                  <Link href={c.href} className="py-1 hover:text-white hover:underline">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current="page" className="py-1 text-white">
                    {c.label}
                  </span>
                )}
              </li>
            ))}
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
        {children}
      </div>
    </div>
  );
}
