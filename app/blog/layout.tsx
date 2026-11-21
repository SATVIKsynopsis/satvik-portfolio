import type { Metadata } from "next";
import "katex/dist/katex.min.css";
import "./blog.css";
import { blogFontVars } from "@/components/blog/fonts";
import { blog } from "@/lib/blog/site";

export const metadata: Metadata = {
  title: { default: blog.title, template: `%s — ${blog.name}` },
  description: blog.description,
};

export default function BlogRootLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${blogFontVars} blog-root`}>{children}</div>;
}
