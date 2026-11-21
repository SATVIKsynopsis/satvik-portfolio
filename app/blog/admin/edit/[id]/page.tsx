import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PostEditor from "@/components/blog/admin/PostEditor";
import { getStore } from "@/lib/blog/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Editor" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditPage({ params }: { params: { id: string } }) {
  if (!UUID.test(params.id)) notFound();
  const store = getStore();
  const [post, all] = await Promise.all([store.get(params.id), store.list()]);
  if (!post) notFound();

  const categories = Array.from(new Set(all.map((p) => p.draft.category).filter(Boolean))).sort();
  const tags = Array.from(new Set(all.flatMap((p) => p.draft.tags))).sort();

  return <PostEditor initial={post} categories={categories} tags={tags} />;
}
