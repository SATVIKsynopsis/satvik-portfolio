import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import PostCard, { FeaturedPost } from "@/components/blog/PostCard";
import SearchBox from "@/components/blog/SearchBox";
import Subscribe from "@/components/blog/Subscribe";
import { I } from "@/components/blog/icons";
import { countBy, getPublishedPosts, searchPosts } from "@/lib/blog/posts";
import { blog } from "@/lib/blog/site";
import { cn } from "@/lib/utils";

type SP = { q?: string; category?: string; tag?: string; page?: string };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 100) ?? "";

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const filtered = !!(one(searchParams.q) || one(searchParams.tag) || one(searchParams.category) || Number(one(searchParams.page)) > 1);
  return {
    title: { absolute: blog.title },
    alternates: { canonical: "/blog", types: { "application/rss+xml": "/blog/rss.xml" } },
    openGraph: { type: "website", title: blog.title, description: blog.description, url: "/blog" },
    twitter: { card: "summary", title: blog.title, description: blog.description },
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

function hrefWith(sp: SP, patch: Partial<SP>) {
  const p = new URLSearchParams();
  const merged = { ...sp, ...patch };
  for (const k of ["q", "category", "tag", "page"] as const) {
    const v = merged[k];
    if (v && !(k === "page" && v === "1")) p.set(k, v);
  }
  const s = p.toString();
  return `/blog${s ? `?${s}` : ""}`;
}

export default async function BlogHome({ searchParams }: { searchParams: SP }) {
  const sp: SP = { q: one(searchParams.q), category: one(searchParams.category), tag: one(searchParams.tag), page: one(searchParams.page) };
  const all = await getPublishedPosts();

  let list = all;
  if (sp.category) list = list.filter((p) => p.category.toLowerCase() === sp.category!.toLowerCase());
  if (sp.tag) list = list.filter((p) => p.tags.includes(sp.tag!.toLowerCase()));
  if (sp.q) list = searchPosts(list, sp.q);

  const filtering = !!(sp.q || sp.category || sp.tag);
  const page = Math.max(1, Math.floor(Number(sp.page) || 1));
  const featured = !filtering && page === 1 ? (all.find((p) => p.featured) ?? all[0]) : null;
  const rest = featured ? list.filter((p) => p.id !== featured.id) : list;
  const pages = Math.max(1, Math.ceil(rest.length / blog.pageSize));
  const shown = rest.slice((page - 1) * blog.pageSize, page * blog.pageSize);

  const categories = countBy(all, (p) => [p.category]);
  const tags = countBy(all, (p) => p.tags);

  const chip = (active: boolean) =>
    cn(
      "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[0.8125rem] font-medium transition-colors",
      active ? "border-fg bg-fg text-bg" : "border-line text-muted hover:border-fg hover:text-fg",
    );

  return (
    <div className="mx-auto max-w-wide px-5 lg:px-8">
      <section aria-labelledby="blog-intro" className="pb-12 pt-12 sm:pt-20">
        <p className="section-bar text-xs font-semibold uppercase tracking-[0.14em] text-muted">The {blog.name}</p>
        <h1 id="blog-intro" className="font-serif max-w-4xl text-[clamp(2.25rem,5.2vw,3.75rem)] font-medium leading-[1.08] tracking-[-0.025em] text-fg">
          Writing on compilers, systems, and the <em className="text-accent">machinery</em> underneath software.
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">{blog.description}</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
          <span>
            {all.length} {all.length === 1 ? "article" : "articles"}
          </span>
          <a href="/blog/rss.xml" className="inline-flex items-center gap-1.5 font-medium hover:text-accent">
            <I.Rss className="h-3.5 w-3.5" /> Subscribe via RSS
          </a>
          <a href="#newsletter" className="inline-flex items-center gap-1.5 font-medium hover:text-accent">
            <I.Mail className="h-3.5 w-3.5" /> Get posts by email
          </a>
        </div>
      </section>

      <div className="border-y border-line py-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <Suspense fallback={<div className="h-11 md:w-72" />}>
            <SearchBox className="md:w-72 md:shrink-0" />
          </Suspense>
          {categories.length > 0 && (
            <nav aria-label="Categories" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
              <Link href={hrefWith({ q: sp.q }, {})} className={chip(!sp.category && !sp.tag)} aria-current={!sp.category && !sp.tag ? "page" : undefined}>
                All
              </Link>
              {categories.map((c) => (
                <Link key={c.name} href={hrefWith({ q: sp.q }, { category: c.name })} className={chip(sp.category?.toLowerCase() === c.name.toLowerCase())}>
                  {c.name}
                  <span className="opacity-60">{c.count}</span>
                </Link>
              ))}
            </nav>
          )}
        </div>
      </div>

      {featured && (
        <section aria-label="Featured article" className="border-b border-line py-12 sm:py-16">
          <FeaturedPost post={featured} />
        </section>
      )}

      {/* Hide "Latest" when the featured article is the only one there is. */}
      {!(featured && !filtering && rest.length === 0) && (
      <section aria-labelledby="latest-heading" className="py-12 sm:py-16">
        <div className="mb-10 flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="latest-heading" className="text-base font-medium uppercase tracking-[0.1em] text-muted">
            {sp.q ? `Results for “${sp.q}”` : sp.tag ? `Tagged #${sp.tag}` : sp.category ? sp.category : "Latest articles"}
          </h2>
          {filtering && (
            <Link href="/blog" className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:text-accent-hover">
              <I.X className="h-3.5 w-3.5" /> Clear filters
            </Link>
          )}
        </div>

        {shown.length > 0 ? (
          <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((p, i) => (
              <PostCard key={p.id} post={p} priority={!featured && i < 3} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-line px-6 py-16 text-center">
            <p className="font-serif text-2xl text-fg">{all.length ? "Nothing matches that search." : "The first article is on its way."}</p>
            <p className="mt-2 text-muted">{all.length ? "Try another term, or browse by topic below." : "Check back soon, or subscribe via RSS to hear when it lands."}</p>
          </div>
        )}

        {pages > 1 && (
          <nav aria-label="Pagination" className="mt-16 flex items-center justify-between border-t border-line pt-6">
            {page > 1 ? (
              <Link href={hrefWith(sp, { page: String(page - 1) })} className="inline-flex items-center gap-1 text-sm font-semibold text-fg hover:text-accent" rel="prev">
                <I.ChevronLeft className="h-4 w-4" /> Newer
              </Link>
            ) : (
              <span />
            )}
            <ol className="flex items-center gap-1">
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <li key={n}>
                  <Link
                    href={hrefWith(sp, { page: String(n) })}
                    aria-current={n === page ? "page" : undefined}
                    className={cn("flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-sm font-medium", n === page ? "bg-fg text-bg" : "text-muted hover:bg-subtle hover:text-fg")}
                  >
                    {n}
                  </Link>
                </li>
              ))}
            </ol>
            {page < pages ? (
              <Link href={hrefWith(sp, { page: String(page + 1) })} className="inline-flex items-center gap-1 text-sm font-semibold text-fg hover:text-accent" rel="next">
                Older <I.ChevronRight className="h-4 w-4" />
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </section>
      )}

      <div id="newsletter" className="scroll-mt-24 border-t border-line py-12 sm:py-16">
        <Subscribe source="home" heading="Get new articles by email" className="mx-auto max-w-2xl" />
      </div>

      {tags.length > 0 && (
        <section aria-labelledby="topics-heading" className="border-t border-line py-12 sm:py-16">
          <h2 id="topics-heading" className="mb-6 text-base font-medium uppercase tracking-[0.1em] text-muted">
            Browse by topic
          </h2>
          <ul className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <li key={t.name}>
                <Link href={hrefWith({}, { tag: t.name })} className={chip(sp.tag === t.name)}>
                  #{t.name}
                  <span className="opacity-60">{t.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
