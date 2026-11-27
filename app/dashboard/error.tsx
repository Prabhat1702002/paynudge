"use client";

export default function DashboardError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <h1 className="text-lg font-semibold">The dashboard could not load</h1>
        <p className="mt-2 text-sm text-zinc-500">Check your connection and try again.</p>
        <button type="button" onClick={reset} className="btn-primary mt-6">Try again</button>
      </div>
    </main>
  );
}
