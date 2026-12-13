// Pure helpers over the editor's JSON document. Safe to import on server and client.
import type { JSONContent, PostFields, PostStats, PostStatus, PostRecord } from "./types";

export const WORDS_PER_MINUTE = 230;

export function slugify(input: string, max = 80): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/g, "");
}

/** Returns a slugger that de-duplicates ids within one document (intro, intro-1, …). */
export function createSlugger() {
  const seen = new Map<string, number>();
  return (text: string) => {
    const base = slugify(text) || "section";
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n === 0 ? base : `${base}-${n}`;
  };
}

export function nodeText(node: JSONContent | undefined): string {
  if (!node) return "";
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return "\n";
  if (node.type === "mathInline" || node.type === "mathBlock") return String(node.attrs?.latex ?? "");
  return (node.content ?? []).map(nodeText).join("");
}

export type Heading = { id: string; text: string; level: number };

/**
 * Top-level headings with stable ids. The renderer uses the same function so
 * the table of contents and the anchors always agree.
 */
export function getHeadings(doc: JSONContent): Heading[] {
  const slug = createSlugger();
  const out: Heading[] = [];
  for (const node of doc.content ?? []) {
    if (node.type !== "heading") continue;
    const text = nodeText(node).trim();
    if (!text) continue;
    out.push({ id: slug(text), text, level: Number(node.attrs?.level ?? 2) });
  }
  return out;
}

const BLOCK_TYPES = new Set([
  "paragraph",
  "heading",
  "blockquote",
  "listItem",
  "taskItem",
  "tableCell",
  "tableHeader",
  "callout",
  "details",
  "codeBlock",
]);

/** Plain text with block boundaries preserved as newlines. */
export function getPlainText(doc: JSONContent): string {
  const parts: string[] = [];
  const walk = (node: JSONContent) => {
    if (node.type === "text") parts.push(node.text ?? "");
    else if (node.type === "hardBreak") parts.push("\n");
    else if (node.type === "mathInline" || node.type === "mathBlock") parts.push(` ${node.attrs?.latex ?? ""} `);
    else if (node.type === "image") parts.push(` ${node.attrs?.caption ?? ""} `);
    else if (node.type === "details") parts.push(`${node.attrs?.summary ?? ""}\n`);
    node.content?.forEach(walk);
    if (node.type && BLOCK_TYPES.has(node.type)) parts.push("\n");
  };
  walk(doc);
  return parts.join("").replace(/\n{3,}/g, "\n\n").trim();
}

const countWords = (s: string) => (s.match(/[\p{L}\p{N}][\p{L}\p{N}'’_-]*/gu) ?? []).length;

export function getStats(doc: JSONContent): PostStats & { characters: number; codeLines: number } {
  let prose = 0;
  let code = 0;
  let codeLines = 0;
  let images = 0;
  let diagrams = 0;
  let characters = 0;
  const walk = (node: JSONContent, inCode: boolean) => {
    if (node.type === "codeBlock") {
      const text = nodeText(node);
      code += countWords(text);
      codeLines += text ? text.split("\n").length : 0;
      characters += text.length;
      return;
    }
    if (node.type === "image") images++;
    if (node.type === "mermaid" || node.type === "mathBlock") diagrams++;
    if (node.type === "text") {
      const t = node.text ?? "";
      characters += t.length;
      if (!inCode) prose += countWords(t);
    }
    node.content?.forEach((c) => walk(c, inCode));
  };
  walk(doc, false);
  // Code is read slower than prose but skimmed; figures cost a few seconds each.
  const minutes = (prose + code * 0.6) / WORDS_PER_MINUTE + images * 0.15 + diagrams * 0.3;
  return {
    wordCount: prose + code,
    readingMinutes: Math.max(1, Math.round(minutes)),
    characters,
    codeLines,
  };
}

export function emptyDoc(): JSONContent {
  return { type: "doc", content: [{ type: "paragraph" }] };
}

export function emptyFields(author: string): PostFields {
  return {
    title: "",
    slug: "",
    subtitle: "",
    description: "",
    coverImage: null,
    category: "",
    tags: [],
    author,
    seoTitle: "",
    seoDescription: "",
    canonicalUrl: "",
    featured: false,
    content: emptyDoc(),
  };
}

export function postStatus(rec: Pick<PostRecord, "published" | "publishedAt">, now = Date.now()): PostStatus {
  if (!rec.published || !rec.publishedAt) return "draft";
  return Date.parse(rec.publishedAt) > now ? "scheduled" : "published";
}

const FIELD_KEYS: (keyof PostFields)[] = [
  "title",
  "slug",
  "subtitle",
  "description",
  "coverImage",
  "category",
  "tags",
  "author",
  "seoTitle",
  "seoDescription",
  "canonicalUrl",
  "featured",
  "content",
];

export function pickFields(src: PostFields): PostFields {
  const out = {} as Record<string, unknown>;
  for (const k of FIELD_KEYS) out[k] = src[k];
  return out as PostFields;
}

export function sameFields(a: PostFields, b: PostFields): boolean {
  return JSON.stringify(pickFields(a)) === JSON.stringify(pickFields(b));
}

/** Allow-list URL check shared by editor, validator and renderer. */
export function safeUrl(
  raw: unknown,
  { relative = true, mailto = true }: { relative?: boolean; mailto?: boolean } = {},
): string | null {
  if (typeof raw !== "string") return null;
  const url = raw.trim();
  if (!url || url.length > 2048) return null;
  if (relative && /^(\/(?!\/)|#)/.test(url)) return url;
  try {
    const u = new URL(url);
    if (u.protocol === "https:" || u.protocol === "http:") return u.toString();
    if (mailto && u.protocol === "mailto:") return url;
  } catch {}
  return null;
}

/** Images next/image may optimise. Keep in sync with images.remotePatterns in next.config.js. */
export const isOptimizableImage = (src: string) => src.startsWith("/") || /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i.test(src);

/** Colors the editor can apply. Stored as CSS variables so they adapt to the theme. */
export const TEXT_COLORS = [
  { name: "Default", value: "" },
  { name: "Gray", value: "var(--tc-gray)" },
  { name: "Red", value: "var(--tc-red)" },
  { name: "Orange", value: "var(--tc-orange)" },
  { name: "Yellow", value: "var(--tc-yellow)" },
  { name: "Green", value: "var(--tc-green)" },
  { name: "Blue", value: "var(--tc-blue)" },
  { name: "Purple", value: "var(--tc-purple)" },
  { name: "Pink", value: "var(--tc-pink)" },
] as const;

export const HIGHLIGHT_COLORS = [
  { name: "Yellow", value: "var(--hl-yellow)" },
  { name: "Green", value: "var(--hl-green)" },
  { name: "Blue", value: "var(--hl-blue)" },
  { name: "Purple", value: "var(--hl-purple)" },
  { name: "Pink", value: "var(--hl-pink)" },
  { name: "Red", value: "var(--hl-red)" },
  { name: "Gray", value: "var(--hl-gray)" },
] as const;

const COLOR_RE = /^(var\(--(tc|hl)-[a-z]+\)|#[0-9a-f]{3,8})$/i;
export const safeColor = (c: unknown): string | null => (typeof c === "string" && COLOR_RE.test(c.trim()) ? c.trim() : null);

/** Parses "1,3-5" into a set of line numbers. */
export function parseLineRanges(spec: unknown, max = 5000): Set<number> {
  const out = new Set<number>();
  if (typeof spec !== "string") return out;
  for (const part of spec.split(",")) {
    const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!m) continue;
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    for (let i = Math.min(a, b); i <= Math.min(Math.max(a, b), max); i++) out.add(i);
  }
  return out;
}

export function formatDate(iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = {}) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC", ...opts });
}
