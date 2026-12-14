import type { Metadata } from "next";
import LibraryInsightsView from "@/components/blog/admin/LibraryInsightsView";
import { isRange } from "@/lib/blog/insights";
import { getLibraryInsights, type LibraryInsights } from "@/lib/resources/insights";

export const metadata: Metadata = { title: "Resource insights" };
export const dynamic = "force-dynamic";

export default async function LibraryInsightsPage({ searchParams }: { searchParams: { range?: string } }) {
  const range = isRange(searchParams.range) ? searchParams.range : "30d";
  let data: LibraryInsights | null = null;
  let error: string | null = null;
  try {
    data = await getLibraryInsights(range);
  } catch (e) {
    console.error("[resources] insights failed", e);
    error = (e as Error).message || "Could not load insights";
  }
  return <LibraryInsightsView data={data} error={error} range={range} />;
}
