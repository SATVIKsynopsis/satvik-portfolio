"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { formatDate } from "@/lib/blog/content";
import type { AdminPostRow, EngagementCounts, PostStatus } from "@/lib/blog/types";
import { cn } from "@/lib/utils";
import ThemeToggle from "@/components/ThemeToggle";
import { I } from "../icons";
import { Button, Dialog, Input, toast } from "../ui";
import { adminApi } from "./api";

export function StatusBadge({ status, changes }: { status: PostStatus; changes?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wide",
          status === "published" && "bg-[var(--st-pub-bg)] text-[var(--st-pub)]",
          status === "scheduled" && "bg-[var(--st-sch-bg)] text-[var(--st-sch)]",
          status === "draft" && "bg-subtle text-muted ring-1 ring-inset ring-line",
        )}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
        {status}
      </span>
      {changes && <span className="text-[0.6875rem] font-medium text-muted">· edited</span>}
    </span>
  );
}

const TABS: { id: "all" | PostStatus; label: string }[] = [
  { id: "all", label: "All" },
  { id: "draft", label: "Drafts" },
  { id: "scheduled", label: "Scheduled" },
  { id: "published", label: "Published" },
];

export default function PostList({
  initialRows,
  stats,
  error,
  storage,
  media,
}: {
  initialRows: AdminPostRow[];
  stats: Record<string, EngagementCounts>;
  error: string | null;
  storage: string;
  media: string;
}) {
  const pendingTotal = Object.values(stats).reduce((n, s) => n + s.pending, 0);
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("all");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminPostRow | null>(null);

  const refresh = async () => {
    try {
      setRows((await adminApi.list()).posts);
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  const shown = useMemo(() => {
    const needle = q.toLowerCase().trim();
    return rows.filter(
      (r) => (tab === "all" || r.status === tab) && (!needle || `${r.title} ${r.slug} ${r.category} ${r.tags.join(" ")}`.toLowerCase().includes(needle)),
    );
  }, [rows, tab, q]);

  const run = async (id: string, label: string, fn: () => Promise<unknown>, success?: string) => {
    setBusy(`${id}:${label}`);
    try {
      await fn();
      if (success) toast(success, "success");
      await refresh();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  };

  const create = async () => {
    setBusy("new");
    try {
      const { post } = await adminApi.create();
      router.push(`/blog/admin/edit/${post.id}`);
    } catch (e) {
      toast((e as Error).message, "error");
      setBusy(null);
    }
  };

  const logout = async () => {
    await fetch("/api/blog/auth/logout", { method: "POST" });
    router.replace("/blog/admin/login");
    router.refresh();
  };

  const counts = Object.fromEntries(TABS.map((t) => [t.id, t.id === "all" ? rows.length : rows.filter((r) => r.status === t.id).length]));

  return (
    <div className="min-h-dvh bg-bg">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-wide items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <Link href="/blog" className="text-lg font-bold tracking-tight text-fg">
            Notes<span className="text-accent">.</span> <span className="font-normal text-muted">admin</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/blog/admin/resources" className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-muted hover:bg-subtle hover:text-fg" aria-label="Resources">
              <I.Library className="h-4 w-4" />
              <span className="hidden sm:inline">Resources</span>
            </Link>
            <Link href="/blog/admin/insights" className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-muted hover:bg-subtle hover:text-fg">
              <I.Chart className="h-4 w-4" />
              <span className="hidden sm:inline">Insights</span>
            </Link>
            <Link href="/blog/admin/comments" className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-muted hover:bg-subtle hover:text-fg">
              <I.Message className="h-4 w-4" />
              <span className="hidden sm:inline">Comments</span>
              {pendingTotal > 0 && (
                <span className="rounded-full bg-accent px-1.5 text-[0.6875rem] font-bold leading-[1.15rem] text-white" aria-label={`${pendingTotal} hidden comments to review`}>
                  {pendingTotal}
                </span>
              )}
            </Link>
            <Link href="/blog" target="_blank" className="hidden text-sm font-medium text-muted hover:text-fg sm:inline">
              View blog ↗
            </Link>
            <ThemeToggle />
            <Button variant="ghost" size="sm" onClick={logout} aria-label="Sign out">
              <I.Logout className="h-4 w-4" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-wide px-5 py-10 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-fg">Articles</h1>
            <p className="mt-1 text-sm text-muted">Drafts autosave as you write. Published articles only change when you publish again.</p>
          </div>
          <Button variant="primary" onClick={create} loading={busy === "new"}>
            <I.Plus className="h-4 w-4" /> New article
          </Button>
        </div>

        {(storage === "local" || media === "local") && (
          <div className="mb-6 rounded-lg border border-line bg-subtle px-4 py-3 text-sm text-muted">
            <strong className="text-fg">Local development storage.</strong>{" "}
            {storage === "local" && <>Articles are saved to <code className="font-mono">.blog-data/posts.json</code>. </>}
            {media === "local" && <>Uploads go to <code className="font-mono">.blog-data/uploads</code>. </>}
            Set <code className="font-mono">DATABASE_URL</code> and <code className="font-mono">BLOB_READ_WRITE_TOKEN</code> for production.
          </div>
        )}
        {error && (
          <div role="alert" className="mb-6 rounded-lg border border-accent px-4 py-3 text-sm text-fg">
            <strong className="text-accent">Couldn’t load articles.</strong> {error}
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
                {t.label} <span className="opacity-60">{counts[t.id]}</span>
              </button>
            ))}
          </div>
          <div className="relative sm:w-64">
            <I.Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter articles…" className="pl-9" aria-label="Filter articles" />
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line px-6 py-16 text-center">
            <p className="font-serif text-xl text-fg">{rows.length ? "No articles match." : "No articles yet."}</p>
            {!rows.length && (
              <Button variant="primary" className="mt-5" onClick={create} loading={busy === "new"}>
                <I.Plus className="h-4 w-4" /> Write your first article
              </Button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
            {shown.map((r) => {
              const live = r.status === "published";
              const working = (l: string) => busy === `${r.id}:${l}`;
              return (
                <li key={r.id} className="group flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-subtle sm:flex-row sm:items-center sm:gap-6 sm:px-5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={r.status} changes={r.hasUnpublishedChanges} />
                      {r.category && <span className="text-xs font-semibold uppercase tracking-[0.08em] text-accent">{r.category}</span>}
                    </div>
                    <Link href={`/blog/admin/edit/${r.id}`} className="mt-1.5 block truncate text-[1.0625rem] font-semibold text-fg hover:text-accent">
                      {r.title || <span className="italic text-muted">Untitled draft</span>}
                    </Link>
                    <p className="mt-1 truncate text-xs text-muted">
                      {r.status === "draft" ? "Edited" : r.status === "scheduled" ? "Goes live" : "Published"}{" "}
                      {formatDate(r.status === "draft" ? r.updatedAt : r.publishedAt, { hour: "numeric", minute: "2-digit" })} · {r.wordCount.toLocaleString()} words
                      {r.slug && <> · /blog/{r.slug}</>}
                    </p>
                    {r.status !== "draft" && stats[r.id] && (
                      <p className="mt-1 flex flex-wrap items-center gap-3 text-xs tabular-nums text-muted" aria-label="Engagement">
                        <span className="inline-flex items-center gap-1">
                          <I.Eye className="h-3.5 w-3.5" /> {stats[r.id].views.toLocaleString()}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <I.Heart className="h-3.5 w-3.5" /> {stats[r.id].likes.toLocaleString()}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <I.Message className="h-3.5 w-3.5" /> {stats[r.id].comments.toLocaleString()}
                        </span>
                        {stats[r.id].pending > 0 && (
                          <Link href="/blog/admin/comments" className="font-semibold text-accent hover:underline">
                            {stats[r.id].pending} hidden
                          </Link>
                        )}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link href={`/blog/admin/edit/${r.id}`} className="inline-flex h-8 items-center rounded-lg border border-line px-3 text-[0.8125rem] font-semibold text-fg hover:border-fg">
                      Edit
                    </Link>
                    <Link href={`/blog/admin/preview/${r.id}`} target="_blank" className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[0.8125rem] font-medium text-muted hover:bg-bg hover:text-fg" aria-label="Preview draft">
                      <I.Eye className="h-4 w-4" />
                    </Link>
                    {live && (
                      <Link href={`/blog/${r.slug}`} target="_blank" className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[0.8125rem] font-medium text-muted hover:bg-bg hover:text-fg" aria-label="View live article">
                        <I.External className="h-4 w-4" />
                      </Link>
                    )}
                    {r.status === "draft" ? (
                      <Button size="sm" variant="ghost" loading={working("publish")} onClick={() => run(r.id, "publish", () => adminApi.publish(r.id), "Published")}>
                        Publish
                      </Button>
                    ) : (
                      <Button size="sm" variant="ghost" loading={working("unpublish")} onClick={() => run(r.id, "unpublish", () => adminApi.unpublish(r.id), "Moved back to drafts")}>
                        Unpublish
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" loading={working("dup")} onClick={() => run(r.id, "dup", () => adminApi.duplicate(r.id), "Duplicated")} aria-label="Duplicate">
                      <I.Copy className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="ghost" className="hover:text-accent" onClick={() => setConfirmDelete(r)} aria-label="Delete">
                      <I.Trash className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      <Dialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete article?"
        footer={
          <>
            <Button onClick={() => setConfirmDelete(null)}>Cancel</Button>
            <Button
              variant="accent"
              loading={busy === `${confirmDelete?.id}:delete`}
              onClick={async () => {
                const r = confirmDelete!;
                await run(r.id, "delete", () => adminApi.remove(r.id), "Article deleted");
                setConfirmDelete(null);
              }}
            >
              Delete permanently
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-muted">
          “<strong className="text-fg">{confirmDelete?.title || "Untitled draft"}</strong>” will be removed permanently
          {confirmDelete?.status !== "draft" ? " and taken off the public blog" : ""}. This can’t be undone.
        </p>
      </Dialog>
    </div>
  );
}
