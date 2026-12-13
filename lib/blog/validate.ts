import "server-only";
import { getSchema } from "@tiptap/core";
import type { Schema } from "@tiptap/pm/model";
import { emptyDoc, safeUrl, slugify } from "./content";
import { schemaExtensions } from "./schema";
import type { CoverImage, JSONContent, PostFields } from "./types";

export const MAX_CONTENT_BYTES = 2_000_000;
/** Slugs that would shadow real routes under /blog. */
export const RESERVED_SLUGS = new Set(["admin", "rss.xml", "feed", "media", "category", "tag", "page", "search", "preview"]);

let schema: Schema | null = null;
const getContentSchema = () => (schema ??= getSchema(schemaExtensions()));

export class ValidationError extends Error {
  constructor(public issues: Record<string, string>) {
    super(Object.values(issues)[0] ?? "Invalid input");
  }
}

export const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function validateContent(raw: unknown): JSONContent {
  if (raw == null) return emptyDoc();
  if (typeof raw !== "object") throw new ValidationError({ content: "Content must be a document" });
  const size = JSON.stringify(raw).length;
  if (size > MAX_CONTENT_BYTES) throw new ValidationError({ content: `Article is too large (${Math.round(size / 1000)} kB, max 2 MB)` });
  try {
    const node = getContentSchema().nodeFromJSON(raw);
    node.check();
    return node.toJSON() as JSONContent;
  } catch (e) {
    throw new ValidationError({ content: `Content does not match the editor schema: ${(e as Error).message}` });
  }
}

export function validateCover(raw: unknown): CoverImage | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const src = safeUrl(r.src, { mailto: false });
  if (!src) return null;
  const dim = (v: unknown) => (typeof v === "number" && v > 0 && v < 20000 ? Math.round(v) : undefined);
  return { src, alt: str(r.alt, 300), width: dim(r.width), height: dim(r.height) };
}

/**
 * Validates and normalises the editable fields. Drafts are lenient (empty title is fine);
 * `forPublish` enforces what a public article needs.
 */
export function validateFields(input: unknown, { forPublish = false } = {}): PostFields {
  if (!input || typeof input !== "object") throw new ValidationError({ body: "Expected an object" });
  const r = input as Record<string, unknown>;
  const issues: Record<string, string> = {};

  const title = str(r.title, 200);
  const slug = slugify(str(r.slug, 120) || title);
  if (slug && RESERVED_SLUGS.has(slug)) issues.slug = `"${slug}" is reserved`;

  const canonicalRaw = str(r.canonicalUrl, 2048);
  const canonicalUrl = canonicalRaw ? safeUrl(canonicalRaw, { relative: false, mailto: false }) ?? "" : "";
  if (canonicalRaw && !canonicalUrl) issues.canonicalUrl = "Canonical URL must be an absolute http(s) URL";

  const tags = Array.isArray(r.tags)
    ? Array.from(new Set(r.tags.map((t) => str(t, 40).toLowerCase()).filter(Boolean))).slice(0, 12)
    : [];

  const fields: PostFields = {
    title,
    slug,
    subtitle: str(r.subtitle, 300),
    description: str(r.description, 500),
    coverImage: validateCover(r.coverImage),
    category: str(r.category, 60),
    tags,
    author: str(r.author, 100),
    seoTitle: str(r.seoTitle, 120),
    seoDescription: str(r.seoDescription, 320),
    canonicalUrl,
    featured: r.featured === true,
    content: emptyDoc(),
  };

  try {
    fields.content = validateContent(r.content);
  } catch (e) {
    if (e instanceof ValidationError) Object.assign(issues, e.issues);
    else throw e;
  }

  if (forPublish) {
    if (!fields.title) issues.title = "A title is required to publish";
    if (!fields.slug) issues.slug = "A slug is required to publish";
    if (!fields.author) issues.author = "An author is required to publish";
  }

  if (Object.keys(issues).length) throw new ValidationError(issues);
  return fields;
}
