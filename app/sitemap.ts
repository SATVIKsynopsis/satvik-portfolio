import type { MetadataRoute } from "next";
import { getPublishedPostsSafe } from "@/lib/blog/posts";
import { absoluteUrl, postUrl } from "@/lib/blog/site";
import { getLibrary } from "@/lib/resources/public";
import { resourceUrl } from "@/lib/resources/types";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, resources] = await Promise.all([
    getPublishedPostsSafe(),
    getLibrary().then(
      (l) => l.resources,
      () => [], // keep the rest of the sitemap if the library can't load
    ),
  ]);
  return [
    { url: absoluteUrl("/"), changeFrequency: "monthly", priority: 1 },
    { url: absoluteUrl("/blog"), lastModified: posts[0]?.updatedAt, changeFrequency: "weekly", priority: 0.9 },
    ...posts.map((p) => ({
      url: absoluteUrl(postUrl(p.slug)),
      lastModified: p.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    { url: absoluteUrl("/resources"), lastModified: resources.map((r) => r.updatedAt).sort().pop(), changeFrequency: "weekly", priority: 0.9 },
    ...resources.map((r) => ({
      url: absoluteUrl(resourceUrl(r.slug)),
      lastModified: r.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
  ];
}
