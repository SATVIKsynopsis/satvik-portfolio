// Lives in this group (not in app/resources/) so unknown /resources/<slug> pages still return a real 404.
export default function Loading() {
  return (
    <div role="status" aria-label="Loading resources" className="mx-auto max-w-wide animate-pulse px-5 pt-12 sm:pt-20 lg:px-8">
      <div className="h-12 max-w-2xl rounded-lg bg-subtle" />
      <div className="mt-6 h-5 max-w-xl rounded bg-subtle" />
      <div className="mt-12 h-11 rounded-lg bg-subtle" />
      <div className="mt-12 grid gap-5 pb-20 md:grid-cols-2">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-56 rounded-xl border border-line bg-subtle" />
        ))}
      </div>
    </div>
  );
}
