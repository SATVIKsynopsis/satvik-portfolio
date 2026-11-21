import type { MetadataRoute } from "next";
import { getPublishedPostsSafe } from "@/lib/blog/posts";
import { absoluteUrl, postUrl } from "@/lib/blog/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPublishedPostsSafe();
  return [
    { url: absoluteUrl("/"), changeFrequency: "monthly", priority: 1 },
    { url: absoluteUrl("/blog"), lastModified: posts[0]?.updatedAt, changeFrequency: "weekly", priority: 0.9 },
    ...posts.map((p) => ({
      url: absoluteUrl(postUrl(p.slug)),
      lastModified: p.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
