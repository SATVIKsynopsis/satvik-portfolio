import type { Metadata } from "next";
import ResourceList from "@/components/blog/admin/ResourceList";
import { countMissingStarters } from "@/lib/resources/service";
import { getResourceStore } from "@/lib/resources/store";
import type { ResourceRecord, Term } from "@/lib/resources/types";

export const metadata: Metadata = { title: "Resources" };
export const dynamic = "force-dynamic";

export default async function ResourcesAdmin() {
  let resources: ResourceRecord[] = [];
  let terms: Term[] = [];
  let error: string | null = null;
  try {
    const store = getResourceStore();
    [resources, terms] = await Promise.all([store.list(), store.terms()]);
  } catch (e) {
    console.error("[resources admin]", e);
    error = (e as Error).message || "Could not reach the database";
  }
  return <ResourceList resources={resources} terms={terms} starterCount={error ? 0 : countMissingStarters(resources)} error={error} />;
}
