import Link from "next/link";
export const TabsNav = ({
  base,
  param,
  value,
  items,
}: {
  base: string;
  param: string;
  value: string;
  items: [string, string][];
}) => (
  <nav aria-label="Filter" className="mb-4 flex flex-wrap gap-2">
    {items.map(([k, l]) => (
      <Link key={k} className="chip" aria-current={value === k ? "page" : undefined} href={`${base}?${param}=${k}`}>
        {l}
      </Link>
    ))}
  </nav>
);
