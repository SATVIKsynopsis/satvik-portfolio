import Image from "next/image";
import Link from "next/link";
import { formatDate, getHeadings } from "@/lib/blog/content";
import { blog, postUrl, site } from "@/lib/blog/site";
import type { PostFields, PostStats, PostSummary } from "@/lib/blog/types";
import { ArrowIcon } from "@/components/icons";
import ArticleContent from "../renderer/ArticleContent";
import PostCard, { CategoryLabel, Cover } from "../PostCard";
import { Comments, EngagementProvider, EngagementStats, LikeButton } from "./Engagement";
import Subscribe from "../Subscribe";
import ReadingProgress from "./ReadingProgress";
import ReadTracker from "./ReadTracker";
import ShareBar from "./ShareBar";
import TableOfContents from "./TableOfContents";

export type ArticleData = PostFields & PostStats & { id?: string; publishedAt: string | null; updatedAt: string | null };

type Props = {
  post: ArticleData;
  url: string;
  newer?: PostSummary | null;
  older?: PostSummary | null;
  related?: PostSummary[];
  /** Views, likes and comments. Off in the admin preview. */
  engagement?: boolean;
};

function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  if (name === site.author && site.authorAvatar) {
    return <Image src={site.authorAvatar} alt="" width={size} height={size} className="shrink-0 rounded-full border border-line object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span aria-hidden className="flex shrink-0 items-center justify-center rounded-full bg-fg text-sm font-bold text-bg" style={{ width: size, height: size }}>
      {name
        .split(/\s+/)
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()}
    </span>
  );
}

export default function ArticleView({ post, url, newer, older, related = [], engagement = false }: Props) {
  const headings = getHeadings(post.content);
  const published = post.publishedAt ?? new Date().toISOString();
  const showUpdated = post.updatedAt && Date.parse(post.updatedAt) - Date.parse(published) > 1000 * 60 * 60 * 24;

  const body = (
    <>
      <ReadingProgress />
      {engagement && post.id && <ReadTracker postId={post.id} readingMinutes={post.readingMinutes} />}
      <article className="pb-16" itemScope itemType="https://schema.org/BlogPosting">
        <header className="mx-auto max-w-[48.5rem] px-5 pb-10 pt-10 sm:pt-16">
          <div className="mb-8 flex items-center justify-between gap-4">
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[0.8125rem] text-muted">
            <Link href="/blog" className="hover:text-fg">
              {blog.name}
            </Link>
            {post.category && (
              <>
                <span aria-hidden>/</span>
                <CategoryLabel name={post.category} />
              </>
            )}
          </nav>
          {engagement && <EngagementStats />}
          </div>
          <h1 itemProp="headline" className="font-serif text-[clamp(2.25rem,5.5vw,3.5rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-fg">
            {post.title || "Untitled"}
          </h1>
          {post.subtitle && <p className="font-serif mt-5 text-[1.3125rem] leading-[1.5] text-muted sm:text-[1.4375rem]">{post.subtitle}</p>}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-y border-line py-4">
            <div className="flex items-center gap-3">
              <Avatar name={post.author || site.author} />
              <div className="text-sm leading-tight">
                <p className="font-semibold text-fg" itemProp="author">
                  {post.author || site.author}
                </p>
                <p className="mt-1 flex flex-wrap gap-x-1.5 text-[0.8125rem] text-muted">
                  <time dateTime={published} itemProp="datePublished">
                    {formatDate(published, { month: "long" })}
                  </time>
                  <span aria-hidden>·</span>
                  <span>{post.readingMinutes} min read</span>
                  {showUpdated && (
                    <>
                      <span aria-hidden>·</span>
                      <span>
                        Updated{" "}
                        <time dateTime={post.updatedAt!} itemProp="dateModified">
                          {formatDate(post.updatedAt)}
                        </time>
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>
            <ShareBar url={url} title={post.title} />
          </div>
        </header>

        {post.coverImage && (
          <figure className="mx-auto mb-12 max-w-[64rem] px-5">
            <div className="relative aspect-[16/9] overflow-hidden rounded-2xl border border-line bg-subtle" style={post.coverImage.width && post.coverImage.height ? { aspectRatio: `${post.coverImage.width}/${post.coverImage.height}` } : undefined}>
              <Cover image={post.coverImage} sizes="(max-width: 1024px) 100vw, 1024px" priority />
            </div>
          </figure>
        )}

        <div className="mx-auto grid max-w-[80rem] grid-cols-1 gap-10 px-5 xl:grid-cols-[minmax(0,1fr)_46rem_minmax(0,1fr)]">
          <div className="hidden xl:block" />
          <div id="article-body" className="min-w-0" itemProp="articleBody">
            <TableOfContents headings={headings} variant="inline" />
            <ArticleContent doc={post.content} />
            <div data-article-end aria-hidden className="h-px" />

            {post.tags.length > 0 && (
              <ul className="mt-14 flex flex-wrap gap-2" aria-label="Tags">
                {post.tags.map((t) => (
                  <li key={t}>
                    <Link href={`/blog?tag=${encodeURIComponent(t)}`} className="inline-block rounded-full border border-line px-3 py-1 text-[0.8125rem] text-muted transition-colors hover:border-fg hover:text-fg">
                      #{t}
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
              {engagement ? <LikeButton size="lg" /> : <p className="text-sm font-medium text-muted">Enjoyed this? Share it.</p>}
              <ShareBar url={url} title={post.title} />
            </div>

            <aside className="mt-10 flex items-start gap-4 rounded-xl border border-line bg-subtle p-5 sm:p-6" aria-label="About the author">
              <Avatar name={post.author || site.author} size={52} />
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Written by</p>
                <p className="mt-1 font-semibold text-fg">{post.author || site.author}</p>
                {(post.author || site.author) === site.author && <p className="mt-1 text-sm leading-relaxed text-muted">{site.authorRole}</p>}
                <Link href="/" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover">
                  More about me <ArrowIcon className="h-3 w-3" />
                </Link>
              </div>
            </aside>

            {engagement && post.id && (
              <Subscribe source="article" postId={post.id} heading="Enjoyed this? Get the next post by email." className="mt-10" />
            )}

            {engagement && <Comments />}
          </div>
          <aside className="hidden xl:block">
            <TableOfContents headings={headings} />
          </aside>
        </div>

        {(newer || older) && (
          <nav aria-label="More articles" className="mx-auto mt-16 grid max-w-[48.5rem] gap-4 px-5 sm:grid-cols-2">
            {older ? (
              <Link href={postUrl(older.slug)} className="group rounded-xl border border-line p-5 transition-colors hover:border-fg">
                <span className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">← Previous</span>
                <span className="font-serif mt-2 block text-lg font-semibold leading-snug text-fg group-hover:text-accent">{older.title}</span>
              </Link>
            ) : (
              <span className="hidden sm:block" />
            )}
            {newer && (
              <Link href={postUrl(newer.slug)} className="group rounded-xl border border-line p-5 text-right transition-colors hover:border-fg">
                <span className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Next →</span>
                <span className="font-serif mt-2 block text-lg font-semibold leading-snug text-fg group-hover:text-accent">{newer.title}</span>
              </Link>
            )}
          </nav>
        )}
      </article>

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="border-t border-line bg-subtle py-16">
          <div className="mx-auto max-w-wide px-5">
            <h2 id="related-heading" className="section-bar mb-8 text-base font-medium uppercase tracking-[0.1em] text-muted">
              Related reading
            </h2>
            <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <PostCard key={p.id} post={p} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );

  return engagement && post.id ? <EngagementProvider postId={post.id}>{body}</EngagementProvider> : body;
}
