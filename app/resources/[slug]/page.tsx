import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cover } from "@/components/blog/PostCard";
import { I } from "@/components/blog/icons";
import LibraryTracker from "@/components/resources/LibraryTracker";
import ResourceCard from "@/components/resources/ResourceCard";
import { formatDate } from "@/lib/blog/content";
import { absoluteUrl, site } from "@/lib/blog/site";
import { getLibrary } from "@/lib/resources/public";
import { resourceUrl } from "@/lib/resources/types";

export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    return (await getLibrary()).resources.map((r) => ({ slug: r.slug }));
  } catch {
    return []; // no database at build time: pages render on first request instead
  }
}

type Props = { params: { slug: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = (await getLibrary()).resources.find((x) => x.slug === params.slug);
  if (!r) return { title: "Not found", robots: { index: false } };
  const title = `${r.title} by ${r.author}`;
  const images = r.image ? [{ url: absoluteUrl(r.image.src), width: r.image.width, height: r.image.height, alt: r.image.alt }] : undefined;
  return {
    title: `${r.title} — Compiler Engineering Resources`,
    description: r.description,
    keywords: r.tags,
    alternates: { canonical: resourceUrl(r.slug) },
    openGraph: { type: "article", title, description: r.description, url: absoluteUrl(resourceUrl(r.slug)), siteName: site.author, images },
    twitter: { card: images ? "summary_large_image" : "summary", title, description: r.description, creator: site.twitterHandle, images: images?.map((i) => i.url) },
  };
}

export default async function ResourcePage({ params }: Props) {
  const { resources, categories } = await getLibrary();
  const r = resources.find((x) => x.slug === params.slug);
  if (!r) notFound();

  const category = categories.find((c) => c.id === r.category)?.name;
  const related = resources
    .filter((x) => x.id !== r.id && x.category === r.category)
    .map((x) => ({ x, shared: x.tags.filter((t) => r.tags.includes(t)).length }))
    .sort((a, b) => b.shared - a.shared)
    .slice(0, 2)
    .map(({ x }) => x);

  const facts: [string, React.ReactNode][] = [
    ["Type", <Link key="t" href={`/resources?type=${encodeURIComponent(r.type)}`} className="hover:text-accent">{r.type}</Link>],
    ["Difficulty", <Link key="l" href={`/resources?level=${r.level}`} className="hover:text-accent">{r.level}</Link>],
    ["Category", <Link key="c" href={`/resources?category=${r.category}`} className="hover:text-accent">{category}</Link>],
    ["Added", <time key="d" dateTime={r.publishedAt}>{formatDate(r.publishedAt)}</time>],
  ];

  return (
    <div className="mx-auto max-w-4xl px-5 pb-20 pt-10 sm:pt-14">
      <LibraryTracker resourceId={r.id} />
      <Link href="/resources" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-fg">
        <I.ArrowLeft className="h-4 w-4" /> All resources
      </Link>
      <article className="mt-8">
        <h1 className="max-w-3xl font-serif text-[clamp(2rem,4.5vw,3rem)] font-semibold leading-[1.12] tracking-[-0.02em] text-fg">{r.title}</h1>
        <p className="mt-3 text-lg text-muted">{r.author}</p>
        {r.image && (
          <div className="relative mt-8 aspect-[2/1] overflow-hidden rounded-xl border border-line bg-subtle">
            <Cover image={r.image} sizes="(max-width: 896px) 100vw, 856px" priority />
          </div>
        )}
        <p className="mt-8 max-w-2xl text-lg leading-relaxed text-fg">{r.description}</p>
        <a
          href={r.url}
          target="_blank"
          rel="noopener noreferrer"
          data-track-resource={r.id}
          data-track-from="page"
          className="mt-8 inline-flex items-center gap-2 rounded-lg bg-fg px-6 py-3 text-sm font-semibold text-bg transition-colors hover:bg-accent"
        >
          Explore resource <I.External className="h-4 w-4" />
        </a>
        <p className="mt-3 text-sm text-muted">Opens {new URL(r.url).hostname.replace(/^www\./, "")}</p>

        <dl className="mt-10 grid grid-cols-2 gap-6 border-y border-line py-6 sm:grid-cols-4">
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt className="text-[0.8125rem] text-muted">{k}</dt>
              <dd className="mt-1 text-[0.9375rem] font-medium text-fg">{v}</dd>
            </div>
          ))}
        </dl>
        {r.tags.length > 0 && (
          <ul aria-label="Tags" className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted">
            {r.tags.map((t) => (
              <li key={t}>
                <Link href={`/resources?q=${encodeURIComponent(t)}`} className="hover:text-accent">
                  #{t}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </article>

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="mt-16">
          <h2 id="related-heading" className="mb-6 font-serif text-2xl font-semibold tracking-tight text-fg">
            More on {category}
          </h2>
          <ul className="grid gap-5 md:grid-cols-2">
            {related.map((x) => (
              <li key={x.id}>
                <ResourceCard resource={x} category={category} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
