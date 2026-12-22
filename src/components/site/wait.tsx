/** Gray shapes shown while a page or its results load. */
const B = ({ c }: { c: string }) => <div className={`rounded-lg bg-[#E9E4DA] ${c}`} />;
export const Grid = ({ n = 9 }: { n?: number }) => (
  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
    {Array.from({ length: n }, (_, i) => (
      <div key={i} className="panel flex gap-4 p-4">
        <B c="size-14 shrink-0" />
        <div className="flex-1 space-y-2.5 py-1">
          <B c="h-4 w-3/4" />
          <B c="h-3 w-1/2" />
        </div>
      </div>
    ))}
  </div>
);
export const CardsWait = ({ title }: { title: string }) => (
  <div role="status" aria-label="Loading" className="animate-pulse">
    <div className="border-b border-border bg-white">
      <div className="wrap space-y-4 py-8">
        <B c="h-4 w-40" />
        <h1 className="text-3xl font-extrabold">{title}</h1>
        <B c="h-5 w-full max-w-2xl" />
      </div>
    </div>
    <div className="wrap py-8">
      <Grid />
    </div>
  </div>
);
export const DashWait = () => (
  <div role="status" aria-label="Loading" className="animate-pulse space-y-4">
    <B c="h-9 w-64" />
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="panel space-y-4 p-5">
          <B c="h-3 w-20" />
          <B c="h-8 w-24" />
        </div>
      ))}
    </div>
    <div className="panel space-y-4 p-6">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <B key={i} c="h-9 w-full" />
      ))}
    </div>
  </div>
);
