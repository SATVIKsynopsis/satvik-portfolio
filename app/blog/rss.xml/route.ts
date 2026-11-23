import { trackFeedFetch } from "@/lib/blog/analytics";
import { getPlainText } from "@/lib/blog/content";
import { getPublishedPost, getPublishedPostsSafe } from "@/lib/blog/posts";
import { absoluteUrl, blog, postUrl, site } from "@/lib/blog/site";
import type { PostSummary } from "@/lib/blog/types";

// Dynamic so a publish shows up immediately (and so feed readers can be counted); the post
// list itself comes from the tagged data cache.
export const dynamic = "force-dynamic";

// Strip characters XML 1.0 forbids, then escape.
const esc = (s: string) =>
  s
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const rfc822 = (iso: string) => new Date(iso).toUTCString();

/** Summary for the item: description → subtitle → the article's opening words. */
async function summary(p: PostSummary) {
  const own = (p.description || p.subtitle).trim();
  if (own) return own;
  try {
    const full = await getPublishedPost(p.slug);
    const text = full ? getPlainText(full.content).replace(/\s+/g, " ").trim() : "";
    return text.length > 280 ? `${text.slice(0, 280).replace(/\s+\S*$/, "")}…` : text || p.title;
  } catch {
    return p.title;
  }
}

/**
 * RSS 2.0 feed, also the source for the Buttondown RSS-to-email automation:
 * published articles only (scheduled ones appear once their time comes), newest first.
 * guid = the article's permanent id, so changing a slug never makes it look like a new post
 * (which would re-send it to every subscriber).
 */
export async function GET() {
  const [posts] = await Promise.all([getPublishedPostsSafe(), trackFeedFetch()]);
  const live = posts
    .filter((p) => Date.parse(p.publishedAt) <= Date.now())
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 50);
  const descriptions = await Promise.all(live.map(summary));

  const items = live
    .map((p, i) => {
      const url = absoluteUrl(postUrl(p.slug));
      return `    <item>
      <title>${esc(p.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="false">urn:uuid:${p.id}</guid>
      <pubDate>${rfc822(p.publishedAt)}</pubDate>
      <description>${esc(descriptions[i])}</description>
      <dc:creator>${esc(p.author || site.author)}</dc:creator>
${p.category ? `      <category>${esc(p.category)}</category>\n` : ""}${p.tags.map((t) => `      <category>${esc(t)}</category>\n`).join("")}${p.coverImage?.src ? `      <media:content url="${esc(absoluteUrl(p.coverImage.src))}" medium="image" />\n` : ""}    </item>`;
    })
    .join("\n");

  const lastBuild = live.reduce((max, p) => (p.updatedAt > max ? p.updatedAt : max), live[0]?.updatedAt ?? "");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${esc(blog.title)}</title>
    <link>${absoluteUrl("/blog")}</link>
    <description>${esc(blog.description)}</description>
    <language>en</language>
    <atom:link href="${absoluteUrl("/blog/rss.xml")}" rel="self" type="application/rss+xml" />
${lastBuild ? `    <lastBuildDate>${rfc822(lastBuild)}</lastBuildDate>\n` : ""}${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      // Readers may cache for 5 minutes, but the CDN must not: every fetch has to reach this
      // function to be counted in Insights. Rendering is cheap (the post list is cached).
      "Cache-Control": "public, max-age=300",
      "Vercel-CDN-Cache-Control": "no-store",
      "CDN-Cache-Control": "no-store",
    },
  });
}
