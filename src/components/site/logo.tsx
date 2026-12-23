/** The site logo. Files for download are in /public/brand and on /brand/. */
export function Logo({ name = "Explore Katy TX", url, light }: { name?: string; url?: string; light?: boolean }) {
  return (
    <img
      src={url || `/brand/explore-katy-wide${light ? "-light" : ""}.svg`}
      alt={name}
      width={150}
      height={47}
      loading={light ? "lazy" : undefined}
      className="h-10 w-auto max-w-[180px] object-contain sm:h-12"
    />
  );
}
