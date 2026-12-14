import type { Metadata } from "next";
import LibraryTracker from "@/components/resources/LibraryTracker";
import ResourceLibrary from "@/components/resources/ResourceLibrary";
import { getPublishedPostsSafe } from "@/lib/blog/posts";
import { absoluteUrl, postUrl, site } from "@/lib/blog/site";
import { filtersFromParams, isFiltering } from "@/lib/resources/filter";
import { getLibrary } from "@/lib/resources/public";
import { BLOG_TAG } from "@/lib/resources/start-here";

const heading = "Compiler Engineering Resources";
const intro = "A curated collection of resources to understand how compilers and programming languages work, from lexical analysis to code generation.";

type SP = Record<string, string | string[] | undefined>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const get = (k: string) => [searchParams[k]].flat()[0] ?? null;
  const title = `${heading} — ${site.author}`;
  const description = `${intro} Books, papers, courses, tools and source code, searchable by topic and difficulty.`;
  return {
    title,
    description,
    keywords: ["compiler engineering", "compilers", "learn compilers", "LLVM", "MLIR", "parsing", "SSA", "programming language implementation"],
    alternates: { canonical: "/resources" },
    openGraph: { type: "website", title: heading, description, url: absoluteUrl("/resources"), siteName: site.author },
    twitter: { card: "summary", title: heading, description, creator: site.twitterHandle },
    // Same rule as the blog: filtered views are for people, the full page is for search engines.
    robots: isFiltering(filtersFromParams({ get })) ? { index: false, follow: true } : { index: true, follow: true },
  };
}

export default async function ResourcesPage() {
  const [library, allPosts] = await Promise.all([getLibrary(), getPublishedPostsSafe()]);
  const posts = allPosts
    .filter((p) => p.tags.includes(BLOG_TAG))
    .reverse() // oldest first, so a series reads in order
    .map((p) => ({ title: p.title, description: p.description || p.subtitle, url: postUrl(p.slug) }));
  const n = library.resources.length;
  return (
    <div className="mx-auto max-w-wide px-5 lg:px-8">
      <LibraryTracker />
      <section aria-labelledby="resources-intro" className="pb-10 pt-12 sm:pb-12 sm:pt-20">
        <div className="section-bar" aria-hidden />
        <h1 id="resources-intro" className="max-w-4xl font-serif text-[clamp(2.25rem,5.2vw,3.75rem)] font-medium leading-[1.08] tracking-[-0.025em] text-fg">
          {heading}
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">{intro}</p>
        {n > 0 && (
          <p className="mt-6 text-sm text-muted">
            <strong className="font-semibold text-fg">{n}</strong> {n === 1 ? "resource" : "resources"}, each linked to its original source
          </p>
        )}
      </section>
      <ResourceLibrary library={library} posts={posts} />
    </div>
  );
}
