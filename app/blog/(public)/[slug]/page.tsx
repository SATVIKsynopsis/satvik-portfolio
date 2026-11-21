import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ArticleView from "@/components/blog/article/ArticleView";
import { getAdjacent, getPublishedPost, getPublishedPosts, getRelated } from "@/lib/blog/posts";
import { absoluteUrl, blog, postUrl, site } from "@/lib/blog/site";

export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    return (await getPublishedPosts()).map((p) => ({ slug: p.slug }));
  } catch {
    return []; // no database at build time: pages render on first request instead
  }
}

type Props = { params: { slug: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPublishedPost(params.slug);
  if (!post) return { title: "Not found", robots: { index: false } };

  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.description || post.subtitle || blog.description;
  const canonical = post.canonicalUrl || absoluteUrl(postUrl(post.slug));
  const images = post.coverImage
    ? [{ url: absoluteUrl(post.coverImage.src), width: post.coverImage.width, height: post.coverImage.height, alt: post.coverImage.alt }]
    : undefined;

  return {
    title: { absolute: `${title} — ${site.author}` },
    description,
    authors: [{ name: post.author || site.author, url: site.url }],
    keywords: post.tags,
    category: post.category || undefined,
    alternates: { canonical, types: { "application/rss+xml": "/blog/rss.xml" } },
    openGraph: {
      type: "article",
      title,
      description,
      url: absoluteUrl(postUrl(post.slug)),
      siteName: blog.title,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.author || site.author],
      section: post.category || undefined,
      tags: post.tags,
      images,
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title,
      description,
      creator: site.twitterHandle,
      images: images?.map((i) => i.url),
    },
  };
}

export default async function ArticlePage({ params }: Props) {
  const [post, all] = await Promise.all([getPublishedPost(params.slug), getPublishedPosts()]);
  if (!post) notFound();

  const url = absoluteUrl(postUrl(post.slug));
  const { newer, older } = getAdjacent(post.slug, all);
  const related = getRelated(post, all);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.seoTitle || post.title,
    description: post.seoDescription || post.description || post.subtitle,
    image: post.coverImage ? [absoluteUrl(post.coverImage.src)] : undefined,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    wordCount: post.wordCount,
    timeRequired: `PT${post.readingMinutes}M`,
    articleSection: post.category || undefined,
    keywords: post.tags.join(", ") || undefined,
    author: { "@type": "Person", name: post.author || site.author, url: site.url },
    publisher: { "@type": "Person", name: site.author, url: site.url },
    mainEntityOfPage: { "@type": "WebPage", "@id": post.canonicalUrl || url },
    url,
  };

  return (
    <>
      <script
        type="application/ld+json"
        // JSON-LD must not be able to close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <ArticleView post={post} url={url} newer={newer} older={older} related={related} engagement />
    </>
  );
}
