import Link from "next/link";
import BlogHeader from "@/components/blog/BlogHeader";
import { profile } from "@/lib/portfolio";
import { blog } from "@/lib/blog/site";

export default function PublicBlogLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="absolute -top-full left-4 z-[999] rounded-b-md bg-accent px-4 py-2 text-sm font-semibold text-white transition-[top] focus:top-0"
      >
        Skip to content
      </a>
      <BlogHeader />
      <main id="main">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-wide flex-col items-center justify-between gap-3 px-5 py-8 text-sm text-muted sm:flex-row lg:px-8">
          <p>
            © {new Date().getFullYear()} {profile.name} · <span className="font-serif italic">{blog.name}</span>
          </p>
          <div className="flex gap-5">
            <Link href="/blog" className="hover:text-fg">Articles</Link>
            <Link href="/resources" className="hover:text-fg">Resources</Link>
            <a href="/blog/rss.xml" className="hover:text-fg">RSS</a>
            <Link href="/" className="hover:text-fg">Portfolio</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
