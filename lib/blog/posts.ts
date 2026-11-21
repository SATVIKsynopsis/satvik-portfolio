import "server-only";
import { unstable_cache } from "next/cache";
import { getStore } from "./store";
import type { PostSummary, PublicPost } from "./types";

export const BLOG_CACHE_TAG = "blog-posts";
// Short TTL so scheduled posts appear on time even without an explicit revalidation.
const TTL = 60;

export const getPublishedPosts = unstable_cache(() => getStore().listPublished(), ["blog-published"], {
  tags: [BLOG_CACHE_TAG],
  revalidate: TTL,
});

export const getPublishedPost = unstable_cache(
  (slug: string) => getStore().getPublishedBySlug(slug),
  ["blog-post"],
  { tags: [BLOG_CACHE_TAG], revalidate: TTL },
);

/** Never throws: the portfolio home page shouldn't break if the database is unreachable. */
export async function getPublishedPostsSafe(): Promise<PostSummary[]> {
  try {
    return await getPublishedPosts();
  } catch (e) {
    console.error("[blog] failed to load posts", e);
    return [];
  }
}

export function getAdjacent(slug: string, posts: PostSummary[]) {
  const i = posts.findIndex((p) => p.slug === slug);
  if (i < 0) return { newer: null, older: null };
  return { newer: posts[i - 1] ?? null, older: posts[i + 1] ?? null };
}

export function getRelated(post: PublicPost | PostSummary, posts: PostSummary[], n = 3): PostSummary[] {
  const tags = new Set(post.tags);
  return posts
    .filter((p) => p.slug !== post.slug)
    .map((p) => ({
      p,
      score: p.tags.filter((t) => tags.has(t)).length * 2 + (post.category && p.category === post.category ? 3 : 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.p.publishedAt.localeCompare(a.p.publishedAt))
    .slice(0, n)
    .map((x) => x.p);
}

export function countBy(posts: PostSummary[], key: (p: PostSummary) => string[]) {
  const counts = new Map<string, number>();
  for (const p of posts) for (const k of key(p)) if (k) counts.set(k, (counts.get(k) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name, count]) => ({ name, count }));
}

export function searchPosts(posts: PostSummary[], q: string) {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return posts;
  return posts
    .map((p) => {
      const title = p.title.toLowerCase();
      const meta = `${p.subtitle} ${p.description} ${p.tags.join(" ")} ${p.category}`.toLowerCase();
      let score = 0;
      for (const t of terms) {
        if (title.includes(t)) score += 5;
        else if (meta.includes(t)) score += 2;
        else if (p.searchText.includes(t)) score += 1;
        else return { p, score: 0 };
      }
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.p);
}
