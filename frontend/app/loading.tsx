export default function Loading() {
  return (
    <div className="container-page py-16">
      <div className="h-4 w-24 animate-pulse rounded bg-surface-2" />
      <div className="mt-4 h-10 w-2/3 max-w-xl animate-pulse rounded-xl bg-surface-2" />
      <div className="mt-3 h-4 w-1/2 max-w-md animate-pulse rounded bg-surface-2" />
      <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="h-40 animate-pulse rounded-2xl border border-line bg-surface"
          />
        ))}
      </div>
    </div>
  );
}
