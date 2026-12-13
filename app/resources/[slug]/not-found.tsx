import Link from "next/link";

export default function ResourceNotFound() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-28 text-center">
      <p className="text-sm font-semibold text-accent">404</p>
      <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-fg">This resource isn’t in the library</h1>
      <p className="mt-4 text-muted">It may have been removed or renamed.</p>
      <Link href="/resources" className="mt-8 inline-block rounded-lg bg-fg px-6 py-3 text-sm font-semibold text-bg transition-colors hover:bg-accent">
        Browse all resources
      </Link>
    </div>
  );
}
