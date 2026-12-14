"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import ThemeToggle from "@/components/ThemeToggle";
import { formatDate } from "@/lib/blog/content";
import { resourceUrl, type ResourceRecord, type ResourceStatus, type Term } from "@/lib/resources/types";
import { cn } from "@/lib/utils";
import { I } from "../icons";
import { Button, Dialog, Input, toast } from "../ui";
import { resourceApi } from "./api";
import { StatusBadge } from "./PostList";
import { DeleteResourceDialog } from "./ResourceForm";
import TermsDialog from "./TermsDialog";

const TABS: { id: "all" | ResourceStatus; label: string }[] = [
  { id: "all", label: "All" },
  { id: "draft", label: "Drafts" },
  { id: "published", label: "Published" },
];

type Props = { resources: ResourceRecord[]; terms: Term[]; starterCount: number; error: string | null };

export default function ResourceList({ resources, terms: initialTerms, starterCount, error }: Props) {
  const router = useRouter();
  const [rows, setRows] = useState(resources);
  const [terms, setTerms] = useState(initialTerms);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("all");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ResourceRecord | null>(null);
  const [editTerms, setEditTerms] = useState(false);
  const [starter, setStarter] = useState(false);

  // Pick up fresh data after router.refresh().
  useEffect(() => setRows(resources), [resources]);
  useEffect(() => setTerms(initialTerms), [initialTerms]);

  const categoryName = useMemo(() => Object.fromEntries(terms.filter((t) => t.kind === "category").map((t) => [t.id, t.name])), [terms]);
  const count = (t: (typeof TABS)[number]["id"]) => (t === "all" ? rows.length : rows.filter((r) => r.status === t).length);
  const shown = useMemo(() => {
    const needle = q.toLowerCase().trim();
    return rows.filter(
      (r) =>
        (tab === "all" || r.status === tab) &&
        (!needle || `${r.fields.title} ${r.fields.author} ${r.fields.type} ${categoryName[r.fields.category] ?? ""} ${r.fields.tags.join(" ")}`.toLowerCase().includes(needle)),
    );
  }, [rows, tab, q, categoryName]);

  const run = async (key: string, fn: () => Promise<string>) => {
    setBusy(key);
    try {
      toast(await fn(), "success");
      return true;
    } catch (e) {
      toast((e as Error).message, "error");
      return false;
    } finally {
      setBusy(null);
    }
  };

  const setStatus = (r: ResourceRecord, status: ResourceStatus) =>
    run(`${r.id}:status`, async () => {
      const { resource } = await resourceApi.update(r.id, { status });
      setRows((xs) => xs.map((x) => (x.id === r.id ? resource : x)));
      return status === "published" ? "Published to /resources" : "Moved back to drafts";
    });

  const remove = async () => {
    const r = confirmDelete!;
    const ok = await run(`${r.id}:delete`, async () => {
      await resourceApi.remove(r.id);
      setRows((xs) => xs.filter((x) => x.id !== r.id));
      return "Resource deleted";
    });
    if (ok) setConfirmDelete(null);
  };

  const importStarter = async (status: ResourceStatus) => {
    const ok = await run(`starter:${status}`, async () => {
      const { added } = await resourceApi.importStarter(status);
      return `${added} resources ${status === "published" ? "published" : "added as drafts"}`;
    });
    if (ok) {
      setStarter(false);
      router.refresh();
    }
  };

  return (
    <div className="min-h-dvh bg-bg">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-wide items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <Link href="/blog/admin" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-fg">
            <I.ArrowLeft className="h-4 w-4" /> Articles
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/blog/admin/resources/insights" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-fg">
              <I.Chart className="h-4 w-4" /> Insights
            </Link>
            <Link href="/resources" target="_blank" className="text-sm font-medium text-muted hover:text-fg">
              View page ↗
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-wide px-5 py-10 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-fg">Resources</h1>
            <p className="mt-1 text-sm text-muted">The compiler engineering library at /resources. Drafts stay private until you publish them.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {starterCount > 0 && (
              <Button onClick={() => setStarter(true)}>
                <I.Download className="h-4 w-4" /> Starter library
              </Button>
            )}
            <Button onClick={() => setEditTerms(true)} disabled={!!error}>
              Categories
            </Button>
            <Link href="/blog/admin/resources/new" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-fg px-4 text-sm font-semibold text-bg transition-colors hover:bg-accent">
              <I.Plus className="h-4 w-4" /> New resource
            </Link>
          </div>
        </div>

        {error && (
          <div role="alert" className="mb-6 rounded-lg border border-accent px-4 py-3 text-sm text-fg">
            <strong className="text-accent">Couldn’t load resources.</strong> {error}
          </div>
        )}

        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Filter by status">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn("whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors", tab === t.id ? "bg-fg text-bg" : "text-muted hover:bg-subtle hover:text-fg")}
              >
                {t.label} <span className="opacity-60">{count(t.id)}</span>
              </button>
            ))}
          </div>
          <div className="relative sm:w-64">
            <I.Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter resources…" className="pl-9" aria-label="Filter resources" />
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line px-6 py-16 text-center">
            <p className="font-serif text-xl text-fg">{rows.length ? "No resources match." : "No resources yet."}</p>
            {!rows.length && !error && <p className="mt-2 text-sm text-muted">Add your first one, or bring in the starter library of {starterCount} checked links and edit from there.</p>}
          </div>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
            {shown.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-subtle sm:flex-row sm:items-center sm:gap-6 sm:px-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={r.status} />
                    <span className="text-xs text-muted">{[categoryName[r.fields.category], r.fields.type, r.fields.level].filter(Boolean).join(" · ")}</span>
                  </div>
                  <Link href={`/blog/admin/resources/${r.id}`} className="mt-1.5 block truncate text-[1.0625rem] font-semibold text-fg hover:text-accent">
                    {r.fields.title}
                  </Link>
                  <p className="mt-1 truncate text-xs text-muted">
                    {r.fields.author && <>{r.fields.author} · </>}
                    {r.publishedAt ? `Added ${formatDate(r.publishedAt)}` : `Edited ${formatDate(r.updatedAt)}`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link href={`/blog/admin/resources/${r.id}`} className="inline-flex h-8 items-center rounded-lg border border-line px-3 text-[0.8125rem] font-semibold text-fg hover:border-fg" aria-label={`Edit ${r.fields.title}`}>
                    Edit
                  </Link>
                  {r.status === "published" && (
                    <Link href={resourceUrl(r.slug)} target="_blank" className="inline-flex h-8 items-center rounded-lg px-2.5 text-muted hover:bg-bg hover:text-fg" aria-label={`View ${r.fields.title} on the site`}>
                      <I.External className="h-4 w-4" />
                    </Link>
                  )}
                  <Button size="sm" variant="ghost" loading={busy === `${r.id}:status`} onClick={() => setStatus(r, r.status === "draft" ? "published" : "draft")}>
                    {r.status === "draft" ? "Publish" : "Unpublish"}
                  </Button>
                  <Button size="sm" variant="ghost" className="hover:text-accent" onClick={() => setConfirmDelete(r)} aria-label={`Delete ${r.fields.title}`}>
                    <I.Trash className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>

      <DeleteResourceDialog resource={confirmDelete} busy={busy === `${confirmDelete?.id}:delete`} onClose={() => setConfirmDelete(null)} onConfirm={remove} />

      {editTerms && <TermsDialog terms={terms} resources={rows} onSaved={setTerms} onClose={() => setEditTerms(false)} />}

      <Dialog
        open={starter}
        onClose={() => setStarter(false)}
        title="Add the starter library"
        footer={
          <>
            <Button loading={busy === "starter:draft"} disabled={!!busy} onClick={() => importStarter("draft")}>
              Add as drafts
            </Button>
            <Button variant="primary" loading={busy === "starter:published"} disabled={!!busy} onClick={() => importStarter("published")}>
              Publish all {starterCount}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-muted">
          Adds {starterCount} curated books, papers, courses and tools that aren’t in your library yet. Links you already have are skipped. Everything can be edited or deleted afterwards.
        </p>
      </Dialog>
    </div>
  );
}
