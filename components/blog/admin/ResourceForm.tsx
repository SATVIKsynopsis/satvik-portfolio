"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ThemeToggle from "@/components/ThemeToggle";
import { emptyResource, LEVELS, RESOURCE_TYPES, resourceUrl, type ResourceFields, type ResourceRecord, type ResourceStatus, type Term } from "@/lib/resources/types";
import { I } from "../icons";
import { Button, Dialog, Field, Input, Select, toast } from "../ui";
import { ApiError, resourceApi } from "./api";
import { Counter, ImageField, TagInput, textarea } from "./MetaPanel";
import { StatusBadge } from "./PostList";

const LIST = "/blog/admin/resources";

export default function ResourceForm({ resource: initial, terms, tags }: { resource: ResourceRecord | null; terms: Term[]; tags: string[] }) {
  const router = useRouter();
  const [saved, setSaved] = useState(initial);
  const [f, setF] = useState<ResourceFields>(initial?.fields ?? emptyResource());
  const [dirty, setDirty] = useState(false);
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"draft" | "published" | "delete" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const live = saved?.status === "published";

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (patch: Partial<ResourceFields>) => {
    setF((prev) => ({ ...prev, ...patch }));
    setDirty(true);
    setIssues((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => !(k in patch))));
  };

  const save = async (status: ResourceStatus) => {
    setBusy(status);
    try {
      const { resource } = saved ? await resourceApi.update(saved.id, { fields: f, status }) : await resourceApi.create(f, status);
      setDirty(false);
      setIssues({});
      toast(status === "published" ? (live ? "Updated on /resources" : "Published to /resources") : live ? "Moved back to drafts" : "Draft saved", "success");
      if (status === "published") {
        router.push(LIST);
        router.refresh();
        return; // keep the button busy until the list appears
      }
      setSaved(resource);
      setF(resource.fields);
      if (!saved) router.replace(`${LIST}/${resource.id}`);
      else router.refresh();
    } catch (e) {
      const found = e instanceof ApiError ? (e.data.issues as Record<string, string> | undefined) : undefined;
      if (found) {
        setIssues(found);
        toast("Some details need attention", "error");
        document.getElementById(`res-${Object.keys(found)[0]}`)?.focus();
      } else toast((e as Error).message, "error");
    }
    setBusy(null);
  };

  const remove = async () => {
    setBusy("delete");
    try {
      await resourceApi.remove(saved!.id);
      setDirty(false);
      toast("Resource deleted", "success");
      router.push(LIST);
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "error");
      setBusy(null);
    }
  };

  const options = (kind: Term["kind"]) =>
    terms
      .filter((t) => t.kind === kind)
      .map((t) => (
        <option key={t.id} value={t.id}>
          {t.name}
        </option>
      ));

  return (
    <div className="min-h-dvh bg-bg">
      <header className="sticky top-0 z-50 border-b border-line bg-bg">
        <div className="mx-auto flex max-w-wide items-center justify-between gap-3 px-5 py-4 lg:px-8">
          <Link href={LIST} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-fg">
            <I.ArrowLeft className="h-4 w-4" /> Resources
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex">
              <ThemeToggle />
            </span>
            <Button size="sm" loading={busy === "draft"} disabled={!!busy} onClick={() => save("draft")}>
              {live ? "Unpublish" : "Save draft"}
            </Button>
            <Button size="sm" variant="primary" loading={busy === "published"} disabled={!!busy || (live && !dirty)} onClick={() => save("published")}>
              {live ? "Update" : "Publish"}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-10">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-fg">{saved ? "Edit resource" : "New resource"}</h1>
          {saved && <StatusBadge status={saved.status} changes={dirty} />}
        </div>
        <p className="mt-1 text-sm text-muted">
          {live ? (
            <>
              Live at{" "}
              <Link href={resourceUrl(saved.slug)} target="_blank" className="font-medium text-fg hover:text-accent">
                {resourceUrl(saved.slug)}
              </Link>
              . Changes appear when you press Update.
            </>
          ) : (
            "Drafts are only visible here. A draft needs just a title; publishing needs every field not marked optional."
          )}
        </p>

        <form className="mt-8 space-y-5" onSubmit={(e) => e.preventDefault()}>
          <Field label="Title" htmlFor="res-title" error={issues.title}>
            <Input id="res-title" autoFocus={!saved} value={f.title} onChange={(e) => set({ title: e.target.value })} maxLength={200} aria-invalid={!!issues.title} placeholder="Crafting Interpreters" />
          </Field>
          <Field label="Link" htmlFor="res-url" error={issues.url} hint="The original source: publisher, author or official documentation.">
            <Input id="res-url" type="url" value={f.url} onChange={(e) => set({ url: e.target.value })} maxLength={2048} aria-invalid={!!issues.url} placeholder="https://craftinginterpreters.com/" />
          </Field>
          <Field label="Author or creator" htmlFor="res-author" error={issues.author}>
            <Input id="res-author" value={f.author} onChange={(e) => set({ author: e.target.value })} maxLength={200} aria-invalid={!!issues.author} placeholder="Robert Nystrom" />
          </Field>
          <Field label="Description" htmlFor="res-description" error={issues.description} aside={<Counter n={f.description.length} max={240} />} hint="What it covers and why it’s worth the time. One to three sentences.">
            <textarea id="res-description" rows={4} value={f.description} onChange={(e) => set({ description: e.target.value })} maxLength={600} aria-invalid={!!issues.description} className={textarea} />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Category" htmlFor="res-category" error={issues.category}>
              <Select id="res-category" value={f.category} onChange={(e) => set({ category: e.target.value })} aria-invalid={!!issues.category}>
                <option value="">Choose…</option>
                {options("category")}
              </Select>
            </Field>
            <Field label="Collection" htmlFor="res-collection" aside="Optional" hint="Section it appears under on the page.">
              <Select id="res-collection" value={f.collection} onChange={(e) => set({ collection: e.target.value })}>
                <option value="">None</option>
                {options("collection")}
              </Select>
            </Field>
            <Field label="Type" htmlFor="res-type" error={issues.type}>
              <Select id="res-type" value={f.type} onChange={(e) => set({ type: e.target.value as ResourceFields["type"] })} aria-invalid={!!issues.type}>
                <option value="">Choose…</option>
                {RESOURCE_TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </Select>
            </Field>
            <Field label="Difficulty" htmlFor="res-level" error={issues.level}>
              <Select id="res-level" value={f.level} onChange={(e) => set({ level: e.target.value as ResourceFields["level"] })} aria-invalid={!!issues.level}>
                <option value="">Choose…</option>
                {LEVELS.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Tags" htmlFor="meta-tags" aside="Optional" hint="Enter or comma to add. Up to 12.">
            <TagInput value={f.tags} onChange={(v) => set({ tags: v })} suggestions={tags} />
          </Field>
          <div className="sm:max-w-sm">
            <ImageField
              label="Thumbnail"
              hint="Optional. Use an image you have the right to publish."
              value={f.image}
              defaultAlt={f.title}
              onChange={(image) => set({ image })}
            />
          </div>
        </form>

        {saved && (
          <div className="mt-10 border-t border-line pt-6">
            <Button size="sm" variant="danger" disabled={!!busy} onClick={() => setConfirmDelete(true)}>
              <I.Trash className="h-3.5 w-3.5" /> Delete resource
            </Button>
          </div>
        )}
      </main>

      <DeleteResourceDialog resource={confirmDelete ? saved : null} busy={busy === "delete"} onClose={() => setConfirmDelete(false)} onConfirm={remove} />
    </div>
  );
}

export function DeleteResourceDialog({ resource, busy, onClose, onConfirm }: { resource: ResourceRecord | null; busy: boolean; onClose: () => void; onConfirm: () => void }) {
  return (
    <Dialog
      open={!!resource}
      onClose={onClose}
      title="Delete resource?"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="accent" loading={busy} onClick={onConfirm}>
            Delete permanently
          </Button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-muted">
        “<strong className="text-fg">{resource?.fields.title}</strong>” will be removed permanently
        {resource?.status === "published" ? " and taken off /resources" : ""}. This can’t be undone.
      </p>
    </Dialog>
  );
}
