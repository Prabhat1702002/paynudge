export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-4 py-24 sm:px-6" role="status" aria-label="Loading dashboard">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-40 rounded-2xl border border-white/[0.06] bg-zinc-900/40" />
        ))}
      </div>
      <div className="mt-6 h-96 rounded-2xl border border-white/[0.06] bg-zinc-900/40" />
    </div>
  );
}
