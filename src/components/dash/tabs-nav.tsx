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
  <nav aria-label="Filter" className="mb-5 flex gap-6 overflow-x-auto border-b border-border">
    {items.map(([k, l]) => (
      <Link
        key={k}
        className="-mb-px border-b-2 border-transparent py-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground hover:text-navy aria-[current=page]:border-primary aria-[current=page]:font-semibold aria-[current=page]:text-navy"
        aria-current={value === k ? "page" : undefined}
        href={`${base}?${param}=${k}`}
      >
        {l}
      </Link>
    ))}
  </nav>
);
