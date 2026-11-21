import type { Metadata } from "next";
import CommentsAdmin from "@/components/blog/admin/CommentsAdmin";
import { getStore } from "@/lib/blog/store";
import type { CommentRecord } from "@/lib/blog/types";

export const metadata: Metadata = { title: "Comments" };
export const dynamic = "force-dynamic";

export default async function CommentsPage() {
  let comments: CommentRecord[] = [];
  let posts: Record<string, { title: string; slug: string }> = {};
  let error: string | null = null;
  try {
    const store = getStore();
    const [cs, ps] = await Promise.all([store.listComments({}), store.list()]);
    comments = cs;
    posts = Object.fromEntries(ps.map((p) => [p.id, { title: p.published?.title || p.draft.title || "Untitled", slug: p.published?.slug || p.draft.slug }]));
  } catch (e) {
    error = (e as Error).message || "Could not load comments";
  }
  return <CommentsAdmin initial={comments} posts={posts} error={error} />;
}
