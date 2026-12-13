import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ResourceForm from "@/components/blog/admin/ResourceForm";
import { getResourceStore } from "@/lib/resources/store";

export const metadata: Metadata = { title: "Edit resource" };
export const dynamic = "force-dynamic";

export default async function EditResource({ params }: { params: { id: string } }) {
  const store = getResourceStore();
  const [terms, all] = await Promise.all([store.terms(), store.list()]);
  const resource = all.find((r) => r.id === params.id);
  if (!resource) notFound();
  return <ResourceForm key={resource.id} resource={resource} terms={terms} tags={[...new Set(all.flatMap((r) => r.fields.tags))].sort()} />;
}
