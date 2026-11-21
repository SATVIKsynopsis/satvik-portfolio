import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PreviewClient from "@/components/blog/admin/PreviewClient";
import { getStats } from "@/lib/blog/content";
import { getStore } from "@/lib/blog/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function PreviewPage({ params, searchParams }: { params: { id: string }; searchParams: { embed?: string } }) {
  if (!UUID.test(params.id)) notFound();
  const post = await getStore().get(params.id);
  if (!post) notFound();
  const stats = getStats(post.draft.content);
  return (
    <PreviewClient
      embedded={searchParams.embed === "1"}
      postId={post.id}
      initial={{ ...post.draft, wordCount: stats.wordCount, readingMinutes: stats.readingMinutes, publishedAt: post.publishedAt, updatedAt: post.updatedAt }}
    />
  );
}
