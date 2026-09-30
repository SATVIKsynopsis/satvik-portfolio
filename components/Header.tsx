"use client";

import { useEffect, useState } from "react";
import { profile } from "@/lib/portfolio";
import { cn } from "@/lib/utils";
import { MoonIcon, SunIcon } from "./icons";

export type NavItem = { id: string; label: string };

export default function Header({ items }: { items: NavItem[] }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const [scrolled, setScrolled] = useState(false);

  // Highlight the section currently in the middle of the viewport
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-40% 0px -55% 0px" },
    );
    document.querySelectorAll("section[id]").forEach((s) => observer.observe(s));
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 bg-bg transition-[border-color] duration-200",
        "border-b",
        scrolled ? "border-line" : "border-transparent",
      )}
    >
      <nav aria-label="Main navigation" className="mx-auto flex max-w-wide items-center justify-between gap-4 px-6 py-4 lg:px-8 lg:py-6">
        <a href="#" className="whitespace-nowrap text-xl font-bold tracking-tight text-fg">
          {profile.name}
          <span aria-hidden className="relative left-0.5 text-4xl leading-[0] text-accent">
            .
          </span>
        </a>

        <button
          type="button"
          aria-label="Toggle navigation"
          aria-expanded={open}
          aria-controls="nav-list"
          onClick={() => setOpen((o) => !o)}
          className="relative z-[100] flex flex-col gap-[5px] p-2 lg:hidden"
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={cn(
                "h-0.5 w-6 rounded bg-fg transition-all duration-300",
                open && i === 0 && "translate-x-[5px] translate-y-[7px] rotate-45",
                open && i === 1 && "opacity-0",
                open && i === 2 && "translate-x-[5px] -translate-y-[7px] -rotate-45",
              )}
            />
          ))}
        </button>

        <ul
          id="nav-list"
          className={cn(
            // mobile drawer
            "fixed right-0 top-0 z-[99] flex h-dvh w-[70%] max-w-[300px] flex-col gap-6 bg-bg px-8 py-24 shadow-[-4px_0_20px_rgba(0,0,0,0.1)] transition-transform duration-300",
            open ? "translate-x-0" : "translate-x-full",
            // desktop inline
            "lg:static lg:h-auto lg:w-auto lg:max-w-none lg:translate-x-0 lg:flex-row lg:items-center lg:gap-8 lg:bg-transparent lg:p-0 lg:shadow-none lg:transition-none",
          )}
        >
          {items.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                onClick={() => setOpen(false)}
                aria-current={active === item.id ? "true" : undefined}
                className={cn(
                  "block py-2 text-lg font-medium transition-colors lg:py-0 lg:text-[0.9375rem]",
                  active === item.id ? "text-accent" : "text-muted hover:text-fg",
                )}
              >
                {item.label}
              </a>
            </li>
          ))}
          <li>
            <ThemeToggle />
          </li>
        </ul>

        <div
          aria-hidden
          onClick={() => setOpen(false)}
          className={cn("fixed inset-0 z-[98] bg-black/40 lg:hidden", open ? "block" : "hidden")}
        />
      </nav>
    </header>
  );
}

function ThemeToggle() {
  const [spin, setSpin] = useState(false);

  const toggle = () => {
    const root = document.documentElement;
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch {}
    setSpin(true);
    setTimeout(() => setSpin(false), 400);
  };

  const iconCls = "h-[18px] w-[18px] transition-transform duration-[400ms] ease-[cubic-bezier(0.34,1.56,0.64,1)]";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle dark mode"
      className={cn(
        "flex items-center justify-center rounded-lg border border-line p-1.5 text-muted transition-colors hover:border-fg hover:text-fg",
        spin && "spin-once",
      )}
    >
      {/* Icon choice is CSS-driven so it's correct before hydration */}
      <MoonIcon className={cn(iconCls, "dark:hidden")} />
      <SunIcon className={cn(iconCls, "hidden dark:block")} />
    </button>
  );
}
