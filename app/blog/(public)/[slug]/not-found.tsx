import Link from "next/link";

export default function ArticleNotFound() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-28 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">404</p>
      <h1 className="font-serif mt-3 text-4xl font-semibold tracking-tight text-fg">This article doesn’t exist</h1>
      <p className="mt-4 text-muted">It may have been unpublished or moved.</p>
      <Link href="/blog" className="mt-8 inline-block rounded-lg bg-fg px-6 py-3 text-sm font-semibold text-bg transition-colors hover:bg-accent">
        Browse all articles
      </Link>
    </div>
  );
}
