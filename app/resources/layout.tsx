import Link from "next/link";
import BlogHeader from "@/components/blog/BlogHeader";
import { blogFontVars } from "@/components/blog/fonts";
import { profile } from "@/lib/portfolio";

export default function ResourcesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={blogFontVars}>
      <a
        href="#main"
        className="absolute -top-full left-4 z-[999] rounded-b-md bg-accent px-4 py-2 text-sm font-semibold text-white transition-[top] focus:top-0"
      >
        Skip to content
      </a>
      <BlogHeader section={{ href: "/resources", label: "Resources" }} />
      <main id="main">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-wide flex-col items-center justify-between gap-3 px-5 py-8 text-sm text-muted sm:flex-row lg:px-8">
          <p>
            © {new Date().getFullYear()} {profile.name} · Linked works belong to their authors
          </p>
          <div className="flex gap-5">
            <Link href="/resources" className="hover:text-fg">Resources</Link>
            <Link href="/blog" className="hover:text-fg">Articles</Link>
            <Link href="/" className="hover:text-fg">Portfolio</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
