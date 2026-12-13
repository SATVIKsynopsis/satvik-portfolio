import type { Metadata } from "next";
import ResourceForm from "@/components/blog/admin/ResourceForm";
import { getResourceStore } from "@/lib/resources/store";

export const metadata: Metadata = { title: "New resource" };
export const dynamic = "force-dynamic";

export default async function NewResource() {
  const store = getResourceStore();
  const [terms, all] = await Promise.all([store.terms(), store.list()]);
  return <ResourceForm resource={null} terms={terms} tags={[...new Set(all.flatMap((r) => r.fields.tags))].sort()} />;
}
