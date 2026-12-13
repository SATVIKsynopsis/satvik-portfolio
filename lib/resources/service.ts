import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";
import { HttpError } from "@/lib/blog/api";
import { safeUrl, slugify } from "@/lib/blog/content";
import { str, validateCover, ValidationError } from "@/lib/blog/validate";
import { DEFAULT_TERMS } from "./defaults";
import { RESOURCES_CACHE_TAG } from "./public";
import { STARTER } from "./starter";
import { getResourceStore, resourceNotFound } from "./store";
import { LEVELS, RESOURCE_TYPES, type ResourceFields, type ResourceRecord, type ResourceStatus, type Term, type TermKind } from "./types";

function revalidateLibrary() {
  revalidateTag(RESOURCES_CACHE_TAG);
  revalidatePath("/resources");
  revalidatePath("/resources/[slug]", "page");
  revalidatePath("/sitemap.xml");
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const sameUrl = (a: string, b: string) => a.replace(/\/$/, "") === b.replace(/\/$/, "");
const oneOf = <T extends string>(list: readonly T[], v: unknown): T | "" => (list.includes(v as T) ? (v as T) : "");

export function parseStatus(v: unknown): ResourceStatus | undefined {
  if (v === undefined) return undefined;
  if (v === "draft" || v === "published") return v;
  throw new HttpError(400, "Unknown status");
}

/** Drafts only need a title; publishing requires everything a visitor sees. */
function validateResource(input: unknown, terms: Term[], others: ResourceRecord[], forPublish: boolean): ResourceFields {
  if (!input || typeof input !== "object") throw new ValidationError({ body: "Expected an object" });
  const r = input as Record<string, unknown>;
  const issues: Record<string, string> = {};
  const term = (kind: TermKind, v: unknown) => (terms.some((t) => t.kind === kind && t.id === v) ? (v as string) : "");

  const rawUrl = str(r.url, 2049);
  let url = "";
  if (rawUrl) {
    url = safeUrl(rawUrl, { relative: false, mailto: false }) ?? "";
    if (!url || !new URL(url).hostname.includes(".")) issues.url = "Enter a full web address, starting with https://";
    else {
      const dup = others.find((o) => o.fields.url && sameUrl(o.fields.url, url));
      if (dup) issues.url = `Already in the library as “${dup.fields.title}”${dup.status === "draft" ? " (draft)" : ""}`;
    }
  }

  const fields: ResourceFields = {
    title: str(r.title, 200),
    author: str(r.author, 200),
    description: str(r.description, 600),
    url,
    category: term("category", r.category),
    collection: term("collection", r.collection),
    type: oneOf(RESOURCE_TYPES, r.type),
    level: oneOf(LEVELS, r.level),
    tags: Array.isArray(r.tags) ? Array.from(new Set(r.tags.map((t) => str(t, 40).toLowerCase()).filter(Boolean))).slice(0, 12) : [],
    image: validateCover(r.image),
  };

  if (!fields.title) issues.title = "Add a title";
  if (forPublish) {
    if (!rawUrl) issues.url = "Add a link to the resource";
    if (!fields.description) issues.description = "Add a short description";
    if (!fields.author) issues.author = "Add the author or creator";
    if (!fields.category) issues.category = "Choose a category";
    if (!fields.type) issues.type = "Choose a type";
    if (!fields.level) issues.level = "Choose a difficulty";
  }
  if (Object.keys(issues).length) throw new ValidationError(issues);
  return fields;
}

function uniqueSlug(title: string, taken: Set<string>) {
  const base = slugify(title) || "resource";
  let slug = base;
  for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
  return slug;
}

async function load(exceptId?: string) {
  const store = getResourceStore();
  const [all, terms] = await Promise.all([store.list(), store.terms()]);
  return { store, terms, others: all.filter((r) => r.id !== exceptId) };
}

export async function createResource(input: unknown, status: ResourceStatus = "draft") {
  const { store, terms, others } = await load();
  const fields = validateResource(input, terms, others, status === "published");
  const now = new Date().toISOString();
  const rec: ResourceRecord = {
    id: crypto.randomUUID(),
    slug: uniqueSlug(fields.title, new Set(others.map((o) => o.slug))),
    status,
    fields,
    publishedAt: status === "published" ? now : null,
    createdAt: now,
    updatedAt: now,
  };
  await store.insert([rec]);
  if (status === "published") revalidateLibrary();
  return rec;
}

/** Saves edits and/or changes status. Saving a published resource updates the public page straight away. */
export async function updateResource(id: string, patch: { fields?: unknown; status?: ResourceStatus }) {
  if (!UUID.test(id)) throw resourceNotFound();
  const { store, terms, others } = await load(id);
  const rec = await store.get(id);
  if (!rec) throw resourceNotFound();

  const status = patch.status ?? rec.status;
  const fields = validateResource(patch.fields ?? rec.fields, terms, others, status === "published");
  // The address follows the title while it's a draft and is frozen once public.
  const slug = rec.status === "published" ? rec.slug : uniqueSlug(fields.title, new Set(others.map((o) => o.slug)));
  const publishedAt = status === "published" ? rec.publishedAt ?? new Date().toISOString() : null;

  const updated = await store.update(id, { slug, status, fields, publishedAt });
  if (rec.status === "published" || status === "published") revalidateLibrary();
  return updated;
}

export async function deleteResource(id: string) {
  if (!UUID.test(id)) throw resourceNotFound();
  const store = getResourceStore();
  const rec = await store.get(id);
  if (!rec) throw resourceNotFound();
  await store.delete(id);
  if (rec.status === "published") revalidateLibrary();
}

/** Replaces all categories or all collections: handles add, rename, reorder and remove in one save. */
export async function saveTerms(kindInput: unknown, input: unknown): Promise<Term[]> {
  if (kindInput !== "category" && kindInput !== "collection") throw new HttpError(400, "Unknown list");
  if (!Array.isArray(input) || input.length > 100) throw new HttpError(400, "Expected a list");
  const kind: TermKind = kindInput;
  const { store, terms, others: resources } = await load();
  const current = terms.filter((t) => t.kind === kind);

  const next: Term[] = [];
  const taken = new Set(current.map((t) => t.id));
  for (const raw of input as Record<string, unknown>[]) {
    const name = str(raw?.name, 60);
    if (!name) throw new ValidationError({ terms: "Every entry needs a name" });
    if (next.some((t) => t.name.toLowerCase() === name.toLowerCase())) throw new ValidationError({ terms: `“${name}” is listed twice` });
    const existing = current.find((t) => t.id === raw.id);
    const id = existing?.id ?? uniqueSlug(name, taken);
    if (next.some((t) => t.id === id)) throw new HttpError(400, "Duplicate entry");
    taken.add(id);
    next.push({ id, kind, name, description: str(raw.description, 300) });
  }
  if (kind === "category" && !next.length) throw new ValidationError({ terms: "Keep at least one category" });

  for (const t of current) {
    if (next.some((n) => n.id === t.id)) continue;
    const used = resources.filter((r) => r.fields[kind] === t.id).length;
    if (used) throw new ValidationError({ terms: `“${t.name}” is used by ${used} ${used === 1 ? "resource" : "resources"}. Move them first.` });
  }

  await store.saveTerms(kind, next);
  revalidateLibrary();
  return store.terms();
}

const missingStarters = (existing: ResourceRecord[]) => STARTER.filter((s) => !existing.some((r) => r.fields.url && sameUrl(r.fields.url, s.url)));

export const countMissingStarters = (existing: ResourceRecord[]) => missingStarters(existing).length;

/** Adds the curated starter set (lib/resources/starter.ts), skipping links the library already has. */
export async function importStarter(status: ResourceStatus) {
  const { store, terms, others: existing } = await load();
  const missing = missingStarters(existing);

  // Bring back any default category/collection the starter set needs but that was removed.
  for (const kind of ["category", "collection"] as const) {
    const have = terms.filter((t) => t.kind === kind);
    const lost = DEFAULT_TERMS.filter((t) => t.kind === kind && !have.some((h) => h.id === t.id) && missing.some((m) => m[kind] === t.id));
    if (lost.length) {
      await store.saveTerms(kind, [...have, ...lost]);
      terms.push(...lost);
    }
  }

  const taken = new Set(existing.map((r) => r.slug));
  const start = Date.now();
  const records = missing.map((s, i): ResourceRecord => {
    const fields = validateResource(s, terms, [], true);
    const slug = uniqueSlug(fields.title, taken);
    taken.add(slug);
    const at = new Date(start - i).toISOString(); // 1 ms apart, so the curated order is kept
    return { id: crypto.randomUUID(), slug, status, fields, publishedAt: status === "published" ? at : null, createdAt: at, updatedAt: at };
  });
  await store.insert(records);
  if (status === "published") revalidateLibrary();
  return records.length;
}
