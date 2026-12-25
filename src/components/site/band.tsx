import { type Crumb, Crumbs } from "./bits";
/** Dark page opening with the title in the middle. */
export function Band({ crumbs, children, tall }: { crumbs: Crumb[]; children: React.ReactNode; tall?: boolean }) {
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
        <Crumbs items={crumbs} dark />
        {children}
      </div>
    </div>
  );
}
