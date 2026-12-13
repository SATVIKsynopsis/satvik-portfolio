"use client";

import { useState } from "react";
import { slugify } from "@/lib/blog/content";
import { absoluteUrl, site } from "@/lib/blog/site";
import type { CoverImage, PostFields } from "@/lib/blog/types";
import { cn } from "@/lib/utils";
import { I } from "../icons";
import { Button, Field, Input, Spinner, Switch, toast } from "../ui";
import { IMAGE_ACCEPT, pickFile, uploadFile } from "../editor/upload";

export type Meta = Omit<PostFields, "content">;

type Props = {
  meta: Meta;
  onChange: (patch: Partial<Meta>) => void;
  onSlugTouched: () => void;
  issues: Record<string, string>;
  warnings: Record<string, string>;
  categories: string[];
  tags: string[];
  onDuplicate: () => void;
  onDelete: () => void;
};

export const textarea = "w-full resize-none rounded-lg border border-line bg-bg px-3 py-2 text-sm leading-relaxed text-fg placeholder:text-muted focus:border-fg focus:outline-none";

export function Counter({ n, max }: { n: number; max: number }) {
  return <span className={cn(n > max && "font-semibold text-accent")}>{n}/{max}</span>;
}

export function TagInput({ value, onChange, suggestions }: { value: string[]; onChange: (v: string[]) => void; suggestions: string[] }) {
  const [draft, setDraft] = useState("");
  const add = (raw: string) => {
    const t = raw.trim().toLowerCase().replace(/^#/, "").replace(/\s+/g, "-").slice(0, 40);
    if (t && !value.includes(t) && value.length < 12) onChange([...value, t]);
    setDraft("");
  };
  return (
    <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-lg border border-line bg-bg px-2 py-1.5 focus-within:border-fg">
      {value.map((t) => (
        <span key={t} className="inline-flex items-center gap-1 rounded-md bg-subtle px-2 py-0.5 text-xs font-medium text-fg ring-1 ring-inset ring-line">
          #{t}
          <button type="button" onClick={() => onChange(value.filter((x) => x !== t))} aria-label={`Remove tag ${t}`} className="text-muted hover:text-accent">
            <I.X className="h-3 w-3" />
          </button>
        </span>
      ))}
      <input
        id="meta-tags"
        list="tag-suggestions"
        value={draft}
        onChange={(e) => (e.target.value.endsWith(",") ? add(e.target.value.slice(0, -1)) : setDraft(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add(draft);
          } else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={() => draft && add(draft)}
        placeholder={value.length ? "" : "rust, compilers, llvm"}
        className="min-w-[6rem] flex-1 bg-transparent text-sm text-fg placeholder:text-muted focus:outline-none"
      />
      <datalist id="tag-suggestions">
        {suggestions.filter((s) => !value.includes(s)).map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
    </div>
  );
}

/** Image upload with preview, alt text, replace and remove. Uploads through the shared media endpoint. */
export function ImageField({ label, hint, value: cover, defaultAlt, onChange }: { label: string; hint: string; value: CoverImage | null; defaultAlt: string; onChange: (v: CoverImage | null) => void }) {
  const [busy, setBusy] = useState(false);
  const upload = async () => {
    const file = await pickFile(IMAGE_ACCEPT);
    if (!file) return;
    setBusy(true);
    try {
      const r = await uploadFile(file, "image");
      onChange({ src: r.url, alt: cover?.alt || defaultAlt, width: r.width, height: r.height });
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Field label={label} hint={hint}>
      {cover ? (
        <div className="space-y-2">
          <div className="relative aspect-[16/9] overflow-hidden rounded-lg border border-line bg-subtle">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cover.src} alt="" className="h-full w-full object-cover" />
            {busy && (
              <div className="absolute inset-0 flex items-center justify-center bg-bg">
                <Spinner />
              </div>
            )}
          </div>
          <Input value={cover.alt} onChange={(e) => onChange({ ...cover, alt: e.target.value })} placeholder="Alt text" aria-label={`${label} alt text`} className={cn(!cover.alt && "border-accent")} />
          <div className="flex gap-2">
            <Button size="sm" onClick={upload} loading={busy}>
              Replace
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onChange(null)}>
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={upload} disabled={busy} className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line text-sm text-muted transition-colors hover:border-fg hover:text-fg">
          {busy ? <Spinner /> : <I.Upload className="h-5 w-5" />}
          {busy ? "Uploading…" : `Upload ${label.toLowerCase()}`}
        </button>
      )}
    </Field>
  );
}

export default function MetaPanel({ meta, onChange, onSlugTouched, issues, warnings, categories, tags, onDuplicate, onDelete }: Props) {
  const seoTitle = meta.seoTitle || meta.title;
  const seoDesc = meta.seoDescription || meta.description || meta.subtitle;
  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Article</h2>
        <Field
          label="URL slug"
          htmlFor="meta-slug"
          error={issues.slug || warnings.slug}
          aside={
            <button type="button" className="font-medium text-accent hover:underline" onClick={() => onChange({ slug: slugify(meta.title) })}>
              From title
            </button>
          }
        >
          <div className="flex items-center rounded-lg border border-line bg-bg focus-within:border-fg">
            <span className="pl-3 text-sm text-muted">/blog/</span>
            <input
              id="meta-slug"
              value={meta.slug}
              onChange={(e) => {
                onSlugTouched();
                onChange({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-{2,}/g, "-") });
              }}
              onBlur={() => onChange({ slug: slugify(meta.slug) })}
              placeholder="my-article"
              className="h-9 min-w-0 flex-1 bg-transparent pr-3 text-sm text-fg focus:outline-none"
            />
          </div>
        </Field>
        <Field label="Description" htmlFor="meta-desc" aside={<Counter n={meta.description.length} max={160} />} hint="Summary for cards, search results and RSS.">
          <textarea id="meta-desc" rows={3} value={meta.description} onChange={(e) => onChange({ description: e.target.value })} className={textarea} maxLength={500} />
        </Field>
        <ImageField
          label="Cover image"
          hint="Shown on cards, at the top of the article and in social previews. 1600×900 works well."
          value={meta.coverImage}
          defaultAlt={meta.title}
          onChange={(coverImage) => onChange({ coverImage })}
        />
        <Field label="Category" htmlFor="meta-category">
          <Input id="meta-category" list="category-suggestions" value={meta.category} onChange={(e) => onChange({ category: e.target.value })} placeholder="Compilers" maxLength={60} />
          <datalist id="category-suggestions">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field label="Tags" htmlFor="meta-tags" hint="Enter or comma to add. Up to 12.">
          <TagInput value={meta.tags} onChange={(v) => onChange({ tags: v })} suggestions={tags} />
        </Field>
        <Field label="Author" htmlFor="meta-author" error={issues.author}>
          <Input id="meta-author" value={meta.author} onChange={(e) => onChange({ author: e.target.value })} placeholder={site.author} />
        </Field>
        <div className="flex items-center justify-between gap-4 rounded-lg border border-line px-3 py-2.5">
          <div>
            <p className="text-[0.8125rem] font-semibold text-fg">Featured</p>
            <p className="text-xs text-muted">Pin to the top of the blog homepage.</p>
          </div>
          <Switch checked={meta.featured} onChange={(v) => onChange({ featured: v })} label="Featured article" />
        </div>
      </section>

      <section className="space-y-4 border-t border-line pt-6">
        <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Search &amp; social</h2>
        <div className="rounded-lg border border-line p-3" aria-label="Search result preview">
          <p className="truncate text-xs text-muted">{absoluteUrl(`/blog/${meta.slug || "…"}`)}</p>
          <p className="mt-0.5 line-clamp-1 text-[0.9375rem] font-medium text-[var(--tc-blue)]">{seoTitle || "Untitled"}</p>
          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted">{seoDesc || "Add a description to control how this article appears in search."}</p>
        </div>
        <Field label="SEO title" htmlFor="meta-seo-title" aside={<Counter n={meta.seoTitle.length} max={60} />} hint="Defaults to the article title.">
          <Input id="meta-seo-title" value={meta.seoTitle} onChange={(e) => onChange({ seoTitle: e.target.value })} placeholder={meta.title} maxLength={120} />
        </Field>
        <Field label="SEO description" htmlFor="meta-seo-desc" aside={<Counter n={meta.seoDescription.length} max={160} />} hint="Defaults to the description.">
          <textarea id="meta-seo-desc" rows={3} value={meta.seoDescription} onChange={(e) => onChange({ seoDescription: e.target.value })} placeholder={meta.description} className={textarea} maxLength={320} />
        </Field>
        <Field label="Canonical URL" htmlFor="meta-canonical" error={issues.canonicalUrl} hint="Only if this was first published elsewhere.">
          <Input id="meta-canonical" type="url" value={meta.canonicalUrl} onChange={(e) => onChange({ canonicalUrl: e.target.value })} placeholder="https://…" />
        </Field>
      </section>

      <section className="flex flex-wrap gap-2 border-t border-line pt-6">
        <Button size="sm" onClick={onDuplicate}>
          <I.Copy className="h-3.5 w-3.5" /> Duplicate
        </Button>
        <Button size="sm" variant="danger" onClick={onDelete}>
          <I.Trash className="h-3.5 w-3.5" /> Delete article
        </Button>
      </section>
    </div>
  );
}
