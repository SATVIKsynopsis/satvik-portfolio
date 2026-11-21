import { getPublishedPostsSafe } from "@/lib/blog/posts";
import { absoluteUrl, blog, postUrl, site } from "@/lib/blog/site";

// Dynamic so a publish shows up immediately; the post list itself comes from the tagged data cache.
export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET() {
  const posts = (await getPublishedPostsSafe()).slice(0, 50);
  const items = posts
    .map((p) => {
      const url = absoluteUrl(postUrl(p.slug));
      return `    <item>
      <title>${esc(p.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate>
      <description>${esc(p.description || p.subtitle || "")}</description>
      <author>${esc(p.author || site.author)}</author>
${p.category ? `      <category>${esc(p.category)}</category>\n` : ""}${p.tags.map((t) => `      <category>${esc(t)}</category>`).join("\n")}
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(blog.title)}</title>
    <link>${absoluteUrl("/blog")}</link>
    <description>${esc(blog.description)}</description>
    <language>en</language>
    <atom:link href="${absoluteUrl("/blog/rss.xml")}" rel="self" type="application/rss+xml" />
${posts[0] ? `    <lastBuildDate>${new Date(posts[0].updatedAt).toUTCString()}</lastBuildDate>\n` : ""}${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, s-maxage=60, stale-while-revalidate=600" },
  });
}
