import type { Metadata } from "next";
import InsightsView from "@/components/blog/admin/InsightsView";
import { getInsights, isRange, type Insights } from "@/lib/blog/insights";

export const metadata: Metadata = { title: "Insights" };
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function InsightsPage({ searchParams }: { searchParams: { range?: string; post?: string } }) {
  const range = isRange(searchParams.range) ? searchParams.range : "30d";
  const postId = searchParams.post && UUID.test(searchParams.post) ? searchParams.post : null;
  let data: Insights | null = null;
  let error: string | null = null;
  try {
    data = await getInsights(range, postId);
  } catch (e) {
    console.error("[blog] insights failed", e);
    error = (e as Error).message || "Could not load insights";
  }
  return <InsightsView data={data} error={error} range={range} postId={postId} />;
}
