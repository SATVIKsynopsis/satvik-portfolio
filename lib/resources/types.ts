import type { CoverImage } from "@/lib/blog/types";

// Shared by the server, the admin and the public page.

export const RESOURCE_TYPES = [
  "Book",
  "Article",
  "Tutorial",
  "Course",
  "Lecture Notes",
  "Paper",
  "Documentation",
  "Tool",
  "Interactive",
  "Repository",
  "Video",
] as const;
export type ResourceType = (typeof RESOURCE_TYPES)[number];

export const LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;
export type Level = (typeof LEVELS)[number];

/**
 * Categories (one per resource) and collections (optional reading-list sections on the page).
 * Both live in storage and are edited from the admin. `id` is a slug and never changes on rename.
 */
export type TermKind = "category" | "collection";
export type Term = { id: string; kind: TermKind; name: string; description: string };

/** Everything the editor can change. */
export type ResourceFields = {
  title: string;
  author: string;
  description: string;
  url: string;
  /** Term ids; "" = not chosen (drafts only, for category). */
  category: string;
  collection: string;
  type: ResourceType | "";
  level: Level | "";
  tags: string[];
  image: CoverImage | null;
};

export type ResourceStatus = "draft" | "published";

export type ResourceRecord = {
  id: string;
  /** Public address: /resources/<slug>. */
  slug: string;
  status: ResourceStatus;
  fields: ResourceFields;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

/** A published resource as sent to visitors. */
export type PublicResource = ResourceFields & { id: string; slug: string; publishedAt: string; updatedAt: string };

export type Library = { resources: PublicResource[]; categories: Term[]; collections: Term[] };

export const emptyResource = (): ResourceFields => ({
  title: "",
  author: "",
  description: "",
  url: "",
  category: "",
  collection: "",
  type: "",
  level: "",
  tags: [],
  image: null,
});

export const resourceUrl = (slug: string) => `/resources/${slug}`;
