"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import ThemeToggle from "@/components/ThemeToggle";
import type { CommentRecord, CommentStatus } from "@/lib/blog/types";
import { cn } from "@/lib/utils";
import { I } from "../icons";
import { Button, Dialog, toast } from "../ui";

type Tab = CommentStatus | "all";
// "approved" = visible on the article, "spam" = hidden. "pending" only exists for comments
// from before comments were published instantly.
const TABS: { id: Tab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "approved", label: "Visible" },
  { id: "spam", label: "Hidden" },
  { id: "pending", label: "Pending" },
];
const STATUS_LABEL: Record<CommentStatus, string> = { approved: "visible", spam: "hidden", pending: "pending" };

async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  if (res.status === 401) window.location.href = "/blog/admin/login?next=/blog/admin/comments";
  if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
  return json;
}

export default function CommentsAdmin({ initial, posts, error }: { initial: CommentRecord[]; posts: Record<string, { title: string; slug: string }>; error: string | null }) {
  const [comments, setComments] = useState(initial);
  const [tab, setTab] = useState<Tab>("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<CommentRecord | null>(null);
  const [reply, setReply] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<CommentRecord | null>(null);

  const shown = useMemo(() => comments.filter((c) => tab === "all" || c.status === tab), [comments, tab]);
  const count = (t: Tab) => (t === "all" ? comments.length : comments.filter((c) => c.status === t).length);
  const byId = useMemo(() => new Map(comments.map((c) => [c.id, c])), [comments]);

  const setStatus = async (c: CommentRecord, status: CommentStatus) => {
    setBusy(`${c.id}:${status}`);
    try {
      const { comment } = await call(`/api/blog/admin/comments/${c.id}`, "PATCH", { status });
      setComments((xs) => xs.map((x) => (x.id === c.id ? comment : x)));
      toast(status === "approved" ? "Now visible on the article" : "Hidden from the article", "success");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  };

  const remove = async (c: CommentRecord) => {
    setBusy(`${c.id}:delete`);
    try {
      await call(`/api/blog/admin/comments/${c.id}`, "DELETE");
      setComments((xs) => xs.filter((x) => x.id !== c.id && x.parentId !== c.id));
      setConfirmDelete(null);
      toast("Comment deleted", "success");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  };

  const sendReply = async () => {
    if (!replyTo || !reply.trim()) return;
    setBusy("reply");
    try {
      const { comment } = await call(`/api/blog/posts/${replyTo.postId}/comments`, "POST", { body: reply, parentId: replyTo.id });
      setComments((xs) => [{ ...comment, postId: replyTo.postId, status: "approved", email: "", ipHash: "" }, ...xs]);
      setReplyTo(null);
      setReply("");
      toast("Reply published", "success");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="min-h-dvh bg-bg">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-wide items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <Link href="/blog/admin" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-fg">
            <I.ArrowLeft className="h-4 w-4" /> Articles
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-10">
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-fg">Comments</h1>
        <p className="mt-1 text-sm text-muted">Comments appear on articles as soon as they’re posted. Hide or delete anything that doesn’t belong; comments with lots of links are hidden automatically for you to review.</p>

        {error && (
          <div role="alert" className="mt-6 rounded-lg border border-accent px-4 py-3 text-sm text-fg">
            <strong className="text-accent">Couldn’t load comments.</strong> {error}
          </div>
        )}

        <div className="mb-5 mt-8 flex gap-1 overflow-x-auto" role="tablist" aria-label="Filter comments">
          {TABS.filter((t) => t.id !== "pending" || count("pending") > 0).map((t) => (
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

        {shown.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line px-6 py-14 text-center">
            <p className="font-serif text-xl text-fg">{tab === "all" ? "No comments yet." : "Nothing here."}</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {shown.map((c) => {
              const post = posts[c.postId];
              const parent = c.parentId ? byId.get(c.parentId) : null;
              const working = (k: string) => busy === `${c.id}:${k}`;
              return (
                <li key={c.id} className="rounded-xl border border-line p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    <span className="font-semibold text-fg">{c.name}</span>
                    {c.isAuthor && <span className="rounded-full bg-accent px-1.5 py-px text-[0.625rem] font-bold uppercase text-white">You</span>}
                    {c.email && (
                      <a href={`mailto:${c.email}`} className="text-xs text-muted hover:text-fg">
                        {c.email}
                      </a>
                    )}
                    {c.website && (
                      <a href={c.website} target="_blank" rel="nofollow noopener noreferrer" className="text-xs text-muted hover:text-fg">
                        {c.website.replace(/^https?:\/\//, "")}
                      </a>
                    )}
                    <span className={cn("ml-auto rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold uppercase", c.status === "approved" ? "bg-[var(--st-pub-bg)] text-[var(--st-pub)]" : c.status === "spam" ? "bg-subtle text-accent" : "bg-subtle text-muted ring-1 ring-inset ring-line")}>
                      {STATUS_LABEL[c.status]}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {new Date(c.createdAt).toLocaleString()} · on{" "}
                    {post?.slug ? (
                      <Link href={`/blog/${post.slug}#comment-${c.id}`} target="_blank" className="font-medium text-fg hover:text-accent">
                        {post.title}
                      </Link>
                    ) : (
                      <span className="font-medium text-fg">{post?.title ?? "Deleted article"}</span>
                    )}
                    {parent && <> · replying to {parent.name}</>}
                  </p>
                  <p className="mt-3 whitespace-pre-line break-words text-[0.9375rem] leading-relaxed text-fg">{c.body}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {c.status !== "approved" && (
                      <Button size="sm" variant="primary" loading={working("approved")} onClick={() => setStatus(c, "approved")}>
                        <I.Eye className="h-3.5 w-3.5" /> Show
                      </Button>
                    )}
                    {c.status === "approved" && !c.isAuthor && (
                      <Button size="sm" onClick={() => setReplyTo(c)}>
                        <I.Reply className="h-3.5 w-3.5" /> Reply
                      </Button>
                    )}
                    {c.status !== "spam" && !c.isAuthor && (
                      <Button size="sm" variant="ghost" loading={working("spam")} onClick={() => setStatus(c, "spam")}>
                        <I.Shield className="h-3.5 w-3.5" /> Hide
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" className="hover:text-accent" onClick={() => setConfirmDelete(c)} aria-label="Delete comment">
                      <I.Trash className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      <Dialog
        open={!!replyTo}
        onClose={() => setReplyTo(null)}
        title={`Reply to ${replyTo?.name ?? ""}`}
        footer={
          <>
            <Button onClick={() => setReplyTo(null)}>Cancel</Button>
            <Button variant="primary" loading={busy === "reply"} disabled={!reply.trim()} onClick={sendReply}>
              Publish reply
            </Button>
          </>
        }
      >
        <blockquote className="mb-4 border-l-2 border-line pl-3 text-sm text-muted">{replyTo?.body.slice(0, 400)}</blockquote>
        <textarea
          autoFocus
          rows={5}
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          maxLength={3000}
          aria-label="Your reply"
          className="w-full resize-y rounded-lg border border-line bg-bg px-3 py-2 text-sm text-fg focus:border-fg focus:outline-none"
        />
      </Dialog>

      <Dialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete comment?"
        footer={
          <>
            <Button onClick={() => setConfirmDelete(null)}>Cancel</Button>
            <Button variant="accent" loading={busy === `${confirmDelete?.id}:delete`} onClick={() => confirmDelete && remove(confirmDelete)}>
              Delete permanently
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">This removes the comment{confirmDelete && !confirmDelete.parentId ? " and its replies" : ""}. It can’t be undone.</p>
      </Dialog>
    </div>
  );
}
