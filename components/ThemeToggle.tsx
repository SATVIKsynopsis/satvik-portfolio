"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { MoonIcon, SunIcon } from "./icons";

export default function ThemeToggle() {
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
