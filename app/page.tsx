import Connect from "@/components/Connect";
import Experience from "@/components/Experience";
import Header, { type NavItem } from "@/components/Header";
import Hero from "@/components/Hero";
import ListSection from "@/components/ListSection";
import Projects from "@/components/Projects";
import Skills from "@/components/Skills";
import { getPublishedPostsSafe } from "@/lib/blog/posts";
import { postUrl } from "@/lib/blog/site";
import { openSource, profile, writing } from "@/lib/portfolio";

// Picks up newly published blog posts (publishing also revalidates this page).
export const revalidate = 300;

export default async function Home() {
  const posts = await getPublishedPostsSafe();
  const blogWriting = posts.map((p) => ({
    date: p.publishedAt,
    displayDate: new Date(p.publishedAt).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }),
    title: p.title,
    excerpt: p.description || p.subtitle,
    url: postUrl(p.slug),
    internal: true,
  }));
  const allWriting = [...blogWriting, ...writing.map((w) => ({ ...w, internal: false }))];
  const hasWriting = allWriting.length > 0;

  const nav: NavItem[] = [
    { id: "experience", label: "Experience" },
    { id: "open-source", label: "Open Source" },
    { id: "projects", label: "Projects" },
    { id: "skills", label: "Skills" },
    ...(hasWriting ? [{ id: "writing", label: "Writing" }] : []),
    { id: "find-me-online", label: "Find Me Online" },
    { id: "blog", label: "Blog", href: "/blog" },
    { id: "resources", label: "Resources", href: "/resources" },
  ];

  const latestWriting = [...allWriting].sort((a, b) => +new Date(b.date) - +new Date(a.date)).slice(0, 5);

  return (
    <>
      <div className="page-loader" aria-hidden>
        <div className="page-loader__dot" />
      </div>

      <a
        href="#main"
        className="absolute -top-full left-4 z-[999] rounded-b-md bg-accent px-4 py-2 text-sm font-semibold text-white transition-[top] focus:top-0"
      >
        Skip to content
      </a>

      <Header items={nav} />

      <main id="main" className="mx-5 max-w-content lg:mx-auto">
        <Hero />
        <Experience />
        <ListSection
          id="open-source"
          title="Open Source"
          rows={openSource.map((c) => ({
            key: c.org,
            meta: c.period,
            sub: c.org,
            title: c.title,
            body: c.description,
            highlights: c.highlights,
            url: c.url,
          }))}
        />
        <Projects />
        <Skills />
        {hasWriting && (
          <ListSection
            id="writing"
            title="Writing"
            rows={latestWriting.map((w) => ({
              key: w.url,
              meta: w.displayDate,
              title: w.title,
              body: w.excerpt,
              url: w.url,
              internal: w.internal,
            }))}
          />
        )}
        <Connect />
      </main>

      <footer className="border-t border-line p-8 text-center">
        <p className="text-sm text-muted">
          © {new Date().getFullYear()} {profile.name}
        </p>
      </footer>
    </>
  );
}
