"use client";

import { useEffect, useState } from "react";
import type { Heading } from "@/lib/blog/content";
import { cn } from "@/lib/utils";

/** Highlights the section currently being read. */
function useActiveHeading(ids: string[]) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!ids.length) return;
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    const onScroll = () => {
      const y = window.scrollY + 120;
      let current: string | null = null;
      for (const el of els) if (el.offsetTop <= y) current = el.id;
      setActive(current ?? els[0]?.id ?? null);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ids]);
  return active;
}

export default function TableOfContents({ headings, variant = "rail" }: { headings: Heading[]; variant?: "rail" | "inline" }) {
  const shown = headings.filter((h) => h.level <= 3);
  const active = useActiveHeading(shown.map((h) => h.id));
  if (shown.length < 2) return null;
  const min = Math.min(...shown.map((h) => h.level));

  const list = (
    <ol className="space-y-0.5 border-l border-line">
      {shown.map((h) => (
        <li key={h.id}>
          <a
            href={`#${h.id}`}
            aria-current={active === h.id ? "location" : undefined}
            style={{ paddingLeft: `${(h.level - min) * 0.85 + 0.9}rem` }}
            className={cn(
              "-ml-px block border-l-2 py-1 text-[0.8125rem] leading-snug transition-colors",
              active === h.id ? "border-accent font-medium text-fg" : "border-transparent text-muted hover:text-fg",
            )}
          >
            {h.text}
          </a>
        </li>
      ))}
    </ol>
  );

  if (variant === "inline") {
    return (
      <details className="toc-inline group mb-10 rounded-lg border border-line bg-subtle px-4 py-3 xl:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-fg">
          On this page
          <span aria-hidden className="text-muted transition-transform group-open:rotate-180">
            ▾
          </span>
        </summary>
        <nav aria-label="Table of contents" className="mt-3">
          {list}
        </nav>
      </details>
    );
  }

  return (
    <nav aria-label="Table of contents" className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto pb-8">
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.1em] text-muted">On this page</p>
      {list}
    </nav>
  );
}
