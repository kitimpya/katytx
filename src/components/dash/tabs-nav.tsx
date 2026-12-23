import Link from "@/components/dash/link";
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
  <nav aria-label="Filter" className="mb-4 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full bg-white p-1.5">
    {items.map(([k, l]) => (
      <Link
        key={k}
        className="rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap text-muted-foreground hover:text-navy aria-[current=page]:bg-muted aria-[current=page]:font-semibold aria-[current=page]:text-navy"
        aria-current={value === k ? "page" : undefined}
        href={`${base}?${param}=${k}`}
      >
        {l}
      </Link>
    ))}
  </nav>
);
