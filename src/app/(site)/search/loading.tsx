export default function Loading() {
  return (
    <div className="wrap animate-pulse py-10" aria-label="Loading">
      <div className="h-10 w-72 rounded-lg bg-[#DCE3EC]" />
      <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className="panel flex gap-4 p-4">
            <div className="size-14 rounded-lg bg-[#E6EDF3]" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-3/4 rounded bg-[#E6EDF3]" />
              <div className="h-3 w-1/2 rounded bg-[#E6EDF3]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
