import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/lib/blog/content";
import { postUrl } from "@/lib/blog/site";
import type { CoverImage, PostSummary } from "@/lib/blog/types";
import { cn } from "@/lib/utils";
import { isOptimizableImage } from "./renderer/ArticleContent";

export function Cover({ image, sizes, priority, className }: { image: CoverImage; sizes: string; priority?: boolean; className?: string }) {
  const cls = cn("h-full w-full object-cover", className);
  if (isOptimizableImage(image.src)) {
    return <Image src={image.src} alt={image.alt} fill sizes={sizes} priority={priority} className={cls} />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={image.src} alt={image.alt} loading={priority ? "eager" : "lazy"} className={cn("absolute inset-0", cls)} />;
}

export function PostMeta({ post, className }: { post: Pick<PostSummary, "publishedAt" | "readingMinutes">; className?: string }) {
  return (
    <p className={cn("flex flex-wrap items-center gap-x-2 text-[0.8125rem] text-muted", className)}>
      <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
      <span aria-hidden>·</span>
      <span>{post.readingMinutes} min read</span>
    </p>
  );
}

export function CategoryLabel({ name, link = true }: { name: string; link?: boolean }) {
  if (!name) return null;
  const cls = "text-xs font-semibold uppercase tracking-[0.1em] text-accent";
  return link ? (
    <Link href={`/blog?category=${encodeURIComponent(name)}`} className={cn(cls, "relative z-10 hover:underline")}>
      {name}
    </Link>
  ) : (
    <span className={cls}>{name}</span>
  );
}

/** Card with a stretched link: the whole card is clickable, inner links stay independent. */
export default function PostCard({ post, priority }: { post: PostSummary; priority?: boolean }) {
  return (
    <article className="group relative flex flex-col">
      {post.coverImage && (
        <div className="relative mb-5 aspect-[16/9] overflow-hidden rounded-xl border border-line bg-subtle">
          <Cover
            image={post.coverImage}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
            priority={priority}
            className="transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          />
        </div>
      )}
      <div className={cn("flex flex-1 flex-col", !post.coverImage && "border-t-2 border-fg pt-5")}>
        <CategoryLabel name={post.category} />
        <h3 className="font-serif mt-2 text-[1.375rem] font-semibold leading-snug tracking-[-0.01em] text-fg">
          <Link href={postUrl(post.slug)} className="after:absolute after:inset-0 group-hover:text-accent">
            {post.title}
          </Link>
        </h3>
        {(post.description || post.subtitle) && (
          <p className="mt-2 line-clamp-3 text-[0.9375rem] leading-relaxed text-muted">{post.description || post.subtitle}</p>
        )}
        <PostMeta post={post} className="mt-auto pt-4" />
      </div>
    </article>
  );
}

export function FeaturedPost({ post }: { post: PostSummary }) {
  return (
    <article className="group relative grid items-center gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
      {post.coverImage ? (
        <div className="relative aspect-[16/9] overflow-hidden rounded-2xl border border-line bg-subtle">
          <Cover image={post.coverImage} sizes="(max-width: 1024px) 100vw, 640px" priority className="transition-transform duration-500 ease-out group-hover:scale-[1.02]" />
        </div>
      ) : null}
      <div className={cn(!post.coverImage && "lg:col-span-2 max-w-3xl")}>
        <div className="mb-4 flex items-center gap-3">
          <span className="rounded-full border border-line px-2.5 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-muted">
            Featured
          </span>
          <CategoryLabel name={post.category} />
        </div>
        <h2 className="font-serif text-[clamp(1.875rem,3.6vw,2.625rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-fg">
          <Link href={postUrl(post.slug)} className="after:absolute after:inset-0 group-hover:text-accent">
            {post.title}
          </Link>
        </h2>
        {(post.description || post.subtitle) && <p className="mt-4 text-lg leading-relaxed text-muted">{post.description || post.subtitle}</p>}
        <PostMeta post={post} className="mt-6" />
      </div>
    </article>
  );
}
