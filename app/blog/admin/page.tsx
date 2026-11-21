import type { Metadata } from "next";
import PostList from "@/components/blog/admin/PostList";
import { mediaMode } from "@/lib/blog/media";
import { toAdminRow } from "@/lib/blog/service";
import { getStore, storageMode } from "@/lib/blog/store";
import type { AdminPostRow, EngagementCounts } from "@/lib/blog/types";

export const metadata: Metadata = { title: "Articles" };
export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  let rows: AdminPostRow[] = [];
  let stats: Record<string, EngagementCounts> = {};
  let error: string | null = null;
  try {
    const store = getStore();
    const [posts, counts] = await Promise.all([store.list(), store.countsByPost()]);
    rows = posts.map(toAdminRow);
    stats = counts;
  } catch (e) {
    console.error("[blog admin]", e);
    error = (e as Error).message || "Could not reach the database";
  }
  return <PostList initialRows={rows} stats={stats} error={error} storage={storageMode()} media={mediaMode()} />;
}
