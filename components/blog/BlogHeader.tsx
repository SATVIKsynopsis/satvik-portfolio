"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import ThemeToggle from "@/components/ThemeToggle";
import { profile } from "@/lib/portfolio";
import { blog } from "@/lib/blog/site";
import { cn } from "@/lib/utils";
import { I } from "./icons";

/** Header for the pages beyond the portfolio: the blog and the resource library. */
export default function BlogHeader({ section = { href: "/blog", label: blog.name } }: { section?: { href: string; label: string } }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const link = (href: string, label: string, active: boolean) => (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn("text-[0.9375rem] font-medium transition-colors", active ? "text-fg" : "text-muted hover:text-fg")}
    >
      {label}
    </Link>
  );

  return (
    <header className={cn("sticky top-0 z-50 border-b bg-bg transition-[border-color] duration-200", scrolled ? "border-line" : "border-transparent")}>
      <nav aria-label="Main navigation" className="mx-auto flex max-w-wide items-center justify-between gap-4 px-5 py-4 lg:px-8">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link href="/" className="whitespace-nowrap text-lg font-bold tracking-tight text-fg sm:text-xl" aria-label={`${profile.name} — portfolio`}>
            <span className="sm:hidden">{profile.firstName}</span>
            <span className="hidden sm:inline">{profile.name}</span>
            <span aria-hidden className="relative left-0.5 text-3xl leading-[0] text-accent sm:text-4xl">
              .
            </span>
          </Link>
          <span aria-hidden className="text-lg font-light text-line">
            /
          </span>
          <Link href={section.href} className="truncate font-serif text-lg font-semibold italic tracking-tight text-fg hover:text-accent sm:text-xl">
            {section.label}
          </Link>
        </div>

        <div className="flex items-center gap-5">
          <div className="hidden items-center gap-6 sm:flex">
            {link("/blog", "Articles", pathname === "/blog")}
            {link("/resources", "Resources", pathname.startsWith("/resources"))}
            {link("/", "Portfolio", false)}
          </div>
          <a href="/blog/rss.xml" aria-label="RSS feed" data-tip="RSS feed" className="tip text-muted transition-colors hover:text-fg">
            <I.Rss className="h-[18px] w-[18px]" />
          </a>
          <ThemeToggle />
        </div>
      </nav>
    </header>
  );
}
