import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";
import { emptyFields, getPlainText, getStats, postStatus, sameFields } from "./content";
import { BLOG_CACHE_TAG } from "./posts";
import { site } from "./site";
import { getStore, NotFoundError } from "./store";
import type { AdminPostRow, PostRecord, PublishedSnapshot } from "./types";
import { ValidationError, validateFields } from "./validate";

export function toAdminRow(p: PostRecord): AdminPostRow {
  return {
    id: p.id,
    title: p.draft.title,
    slug: p.draft.slug,
    category: p.draft.category,
    tags: p.draft.tags,
    status: postStatus(p),
    hasUnpublishedChanges: !!p.published && !sameFields(p.draft, p.published),
    publishedAt: p.publishedAt,
    updatedAt: p.updatedAt,
    createdAt: p.createdAt,
    wordCount: getStats(p.draft.content).wordCount,
  };
}

function revalidatePublic(...slugs: (string | null | undefined)[]) {
  revalidateTag(BLOG_CACHE_TAG);
  revalidatePath("/blog");
  revalidatePath("/blog/rss.xml");
  revalidatePath("/sitemap.xml");
  revalidatePath("/");
  for (const s of new Set(slugs)) if (s) revalidatePath(`/blog/${s}`);
}

async function mustGet(id: string) {
  const rec = await getStore().get(id);
  if (!rec) throw new NotFoundError();
  return rec;
}

export async function createPost(input?: unknown) {
  const fields = input ? validateFields(input) : emptyFields(site.author);
  return getStore().create(fields);
}

export async function saveDraft(id: string, input: unknown, expectedVersion?: number) {
  const fields = validateFields(input);
  const store = getStore();
  const rec = await store.saveDraft(id, fields, expectedVersion);
  const warnings: Record<string, string> = {};
  if (fields.slug && (await store.slugTaken(fields.slug, id))) warnings.slug = "Another article already uses this slug";
  return { record: rec, warnings };
}

export async function publishPost(id: string, opts: { publishedAt?: string | null } = {}) {
  const store = getStore();
  const rec = await mustGet(id);
  const fields = validateFields(rec.draft, { forPublish: true });
  if (await store.slugTaken(fields.slug, id)) throw new ValidationError({ slug: "Another article already uses this slug" });

  let publishedAt = rec.publishedAt ?? new Date().toISOString();
  if (opts.publishedAt) {
    const t = Date.parse(opts.publishedAt);
    if (Number.isNaN(t)) throw new ValidationError({ publishedAt: "Invalid publication date" });
    publishedAt = new Date(t).toISOString();
  }

  const stats = getStats(fields.content);
  const snapshot: PublishedSnapshot = {
    ...fields,
    wordCount: stats.wordCount,
    readingMinutes: stats.readingMinutes,
    searchText: getPlainText(fields.content).toLowerCase().slice(0, 50_000),
  };
  const updated = await store.setPublished(id, snapshot, publishedAt);
  revalidatePublic(fields.slug, rec.published?.slug);
  return updated;
}

export async function unpublishPost(id: string) {
  const rec = await mustGet(id);
  const updated = await getStore().setPublished(id, null, null);
  revalidatePublic(rec.published?.slug);
  return updated;
}

export async function duplicatePost(id: string) {
  const rec = await mustGet(id);
  const store = getStore();
  let slug = `${rec.draft.slug || "untitled"}-copy`;
  for (let i = 2; await store.slugTaken(slug); i++) slug = `${rec.draft.slug || "untitled"}-copy-${i}`;
  return store.create({ ...rec.draft, title: rec.draft.title ? `${rec.draft.title} (copy)` : "", slug, featured: false });
}

export async function deletePost(id: string) {
  const rec = await mustGet(id);
  await getStore().delete(id);
  if (rec.published) revalidatePublic(rec.published.slug);
}
