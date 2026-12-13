import "server-only";
import { unstable_cache } from "next/cache";
import { getResourceStore } from "./store";
import type { Library } from "./types";

export const RESOURCES_CACHE_TAG = "resources";

/** The published library. Drafts are excluded by the store query, so they never reach a public page. */
export const getLibrary = unstable_cache(
  async (): Promise<Library> => {
    const store = getResourceStore();
    const [records, terms] = await Promise.all([store.listPublished(), store.terms()]);
    return {
      resources: records.map((r) => ({ ...r.fields, id: r.id, slug: r.slug, publishedAt: r.publishedAt!, updatedAt: r.updatedAt })),
      categories: terms.filter((t) => t.kind === "category"),
      collections: terms.filter((t) => t.kind === "collection"),
    };
  },
  ["resource-library"],
  { tags: [RESOURCES_CACHE_TAG], revalidate: 300 },
);
