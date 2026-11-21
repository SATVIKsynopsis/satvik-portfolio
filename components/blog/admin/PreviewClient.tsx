"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { absoluteUrl, postUrl } from "@/lib/blog/site";
import ArticleView, { type ArticleData } from "../article/ArticleView";
import BlogHeader from "../BlogHeader";

/** Renders a draft exactly like the public article page, updating live from the editor. */
export default function PreviewClient({ initial, embedded, postId }: { initial: ArticleData; embedded: boolean; postId: string }) {
  const [post, setPost] = useState(initial);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      if (e.data?.type === "blog-preview" && e.data.post) setPost(e.data.post as ArticleData);
    };
    window.addEventListener("message", onMsg);
    if (window.parent !== window) window.parent.postMessage({ type: "blog-preview-ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  return (
    <>
      {!embedded && (
        <div className="flex items-center justify-center gap-3 bg-fg px-4 py-2 text-center text-xs font-medium text-bg">
          Draft preview: only you can see this.
          <Link href={`/blog/admin/edit/${postId}`} className="underline">
            Back to editor
          </Link>
        </div>
      )}
      <BlogHeader />
      <main id="main">
        <ArticleView post={post} url={absoluteUrl(postUrl(post.slug || "draft"))} related={[]} />
      </main>
    </>
  );
}
