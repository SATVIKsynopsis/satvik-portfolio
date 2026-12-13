"use client";

export default function ResourcesError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-2xl px-5 py-28 text-center">
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-fg">The library couldn’t load right now</h1>
      <p className="mt-4 text-muted">This is usually temporary. Please try again in a moment.</p>
      <button type="button" onClick={reset} className="mt-8 rounded-lg bg-fg px-6 py-3 text-sm font-semibold text-bg transition-colors hover:bg-accent">
        Try again
      </button>
    </div>
  );
}
