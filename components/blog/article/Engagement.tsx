"use client";

// Views, likes and comments for a published article. Loaded in the browser so counts stay
// live even though the article HTML itself is statically cached.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Engagement, PublicComment } from "@/lib/blog/types";
import { cn } from "@/lib/utils";
import { I } from "../icons";

type Ctx = {
  postId: string;
  data: Engagement | null;
  error: boolean;
  toggleLike: () => void;
  addComment: (c: PublicComment) => void;
};

const EngagementContext = createContext<Ctx | null>(null);
const useEngagement = () => useContext(EngagementContext);

const VIEW_TTL_MS = 24 * 60 * 60 * 1000;

const compact = (n: number) =>
  n < 1000 ? String(n) : n < 10_000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : n < 1_000_000 ? `${Math.round(n / 1000)}k` : `${(n / 1e6).toFixed(1)}M`;

async function post(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, json };
}

export function EngagementProvider({ postId, children }: { postId: string; children: React.ReactNode }) {
  const [data, setData] = useState<Engagement | null>(null);
  const [error, setError] = useState(false);
  const liking = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/blog/posts/${postId}`, { cache: "no-store" });
        if (!res.ok) throw new Error();
        const json = (await res.json()) as Engagement;
        if (cancelled) return;
        setData(json);

        // Count one view per article per browser per day.
        const key = `blog-viewed:${postId}`;
        let last = 0;
        try {
          last = Number(localStorage.getItem(key) ?? 0);
        } catch {}
        if (Date.now() - last > VIEW_TTL_MS) {
          const q = new URLSearchParams(location.search);
          const r = await post(`/api/blog/posts/${postId}/view`, { ref: document.referrer, utm: q.get("utm_source") || q.get("ref") || "" });
          if (r.ok) {
            try {
              localStorage.setItem(key, String(Date.now()));
            } catch {}
            if (!cancelled && typeof r.json.views === "number") setData((d) => (d ? { ...d, views: r.json.views } : d));
          }
        }
      } catch {
        if (!cancelled) setError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [postId]);

  const toggleLike = useCallback(async () => {
    if (!data || liking.current) return;
    liking.current = true;
    const next = !data.liked;
    setData((d) => (d ? { ...d, liked: next, likes: Math.max(0, d.likes + (next ? 1 : -1)) } : d)); // optimistic
    const r = await post(`/api/blog/posts/${postId}/like`, { liked: next });
    if (r.ok) setData((d) => (d ? { ...d, liked: r.json.liked, likes: r.json.likes } : d));
    else setData((d) => (d ? { ...d, liked: !next, likes: Math.max(0, d.likes + (next ? -1 : 1)) } : d));
    liking.current = false;
  }, [data, postId]);

  const addComment = useCallback((c: PublicComment) => setData((d) => (d ? { ...d, comments: [...d.comments, c] } : d)), []);

  const value = useMemo(() => ({ postId, data, error, toggleLike, addComment }), [postId, data, error, toggleLike, addComment]);
  return <EngagementContext.Provider value={value}>{children}</EngagementContext.Provider>;
}

export function LikeButton({ size = "sm" }: { size?: "sm" | "lg" }) {
  const ctx = useEngagement();
  if (!ctx) return null;
  const { data, toggleLike } = ctx;
  const liked = !!data?.liked;
  const count = data?.likes ?? 0;

  if (size === "lg") {
    return (
      <button
        type="button"
        onClick={toggleLike}
        disabled={!data}
        aria-pressed={liked}
        aria-label={liked ? `Unlike (${count} likes)` : `Like this article (${count} likes)`}
        className={cn(
          "group inline-flex items-center gap-2.5 rounded-full border px-5 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60",
          liked ? "border-accent bg-accent text-white" : "border-line text-fg hover:border-accent hover:text-accent",
        )}
      >
        <I.Heart className={cn("h-[18px] w-[18px] transition-transform group-active:scale-90", liked && "like-pop fill-current")} />
        {liked ? "Liked" : "Like"}
        <span className={cn("tabular-nums", liked ? "text-white" : "text-muted")}>{compact(count)}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleLike}
      disabled={!data}
      aria-pressed={liked}
      aria-label={liked ? `Unlike (${count} likes)` : `Like (${count} likes)`}
      data-tip={liked ? "Unlike" : "Like"}
      className={cn("tip inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[0.8125rem] font-medium tabular-nums transition-colors disabled:opacity-60", liked ? "text-accent" : "text-muted hover:bg-subtle hover:text-accent")}
    >
      <I.Heart className={cn("h-4 w-4", liked && "like-pop fill-current")} />
      {data ? compact(count) : "–"}
    </button>
  );
}

/** Compact counters for the top-right of the article header. */
export function EngagementStats() {
  const ctx = useEngagement();
  if (!ctx) return null;
  const { data } = ctx;
  const comments = data?.comments.length ?? 0;
  return (
    <div className="flex items-center gap-0.5" aria-label="Article stats">
      <span className="inline-flex h-8 items-center gap-1.5 px-2 text-[0.8125rem] font-medium tabular-nums text-muted" title={data ? `${data.views.toLocaleString()} views` : undefined}>
        <I.Eye className="h-4 w-4" />
        {data ? compact(data.views) : "–"}
        <span className="sr-only">views</span>
      </span>
      <LikeButton />
      <a href="#comments" data-tip="Comments" aria-label={`${comments} comments`} className="tip inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[0.8125rem] font-medium tabular-nums text-muted transition-colors hover:bg-subtle hover:text-fg">
        <I.Message className="h-4 w-4" />
        {data ? comments : "–"}
      </a>
    </div>
  );
}

// ---------------- Comments ----------------

const PROFILE_KEY = "blog-commenter";
type Profile = { name: string; email: string; website: string };

function readProfile(): Profile {
  try {
    return { name: "", email: "", website: "", ...JSON.parse(localStorage.getItem(PROFILE_KEY) ?? "{}") };
  } catch {
    return { name: "", email: "", website: "" };
  }
}

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?"
  );
}

function timeAgo(iso: string) {
  const s = (Date.now() - Date.parse(iso)) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

/** Plain text with clickable http(s) links. React escapes everything else. */
function Linkified({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s<>"')\]]+)/g);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          <a key={i} href={p} target="_blank" rel="nofollow ugc noopener noreferrer" className="break-all text-fg underline decoration-accent underline-offset-2 hover:text-accent">
            {p}
          </a>
        ) : (
          p
        ),
      )}
    </>
  );
}

function CommentForm({ parentId, onDone, autoFocus }: { parentId?: string; onDone?: () => void; autoFocus?: boolean }) {
  const ctx = useEngagement()!;
  const [profile, setProfile] = useState<Profile>({ name: "", email: "", website: "" });
  const [body, setBody] = useState("");
  const [company, setCompany] = useState(""); // honeypot
  const [busy, setBusy] = useState(false);
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const startedAt = useRef(Date.now());
  const id = parentId ? `reply-${parentId}` : "comment";

  useEffect(() => setProfile(readProfile()), []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setIssues({});
    setMessage(null);
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {}
    const r = await post(`/api/blog/posts/${ctx.postId}/comments`, { ...profile, body, parentId, company, startedAt: startedAt.current });
    setBusy(false);
    if (r.status === 201 && r.json.comment) {
      ctx.addComment(r.json.comment as PublicComment);
      setBody("");
      onDone?.();
    } else if (r.status === 202) {
      setBody("");
      setMessage({ tone: "ok", text: "Thanks! Your comment was held for review because it contains several links." });
    } else {
      if (r.json.issues) setIssues(r.json.issues);
      setMessage({ tone: "error", text: r.json.error || "Couldn’t post your comment. Please try again." });
    }
  };

  const input = "h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm text-fg placeholder:text-muted focus:border-fg focus:outline-none";
  const err = (k: string) => issues[k] && <p className="mt-1 text-xs font-medium text-accent">{issues[k]}</p>;

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <div>
        <label htmlFor={`${id}-body`} className="sr-only">
          {parentId ? "Your reply" : "Your comment"}
        </label>
        <textarea
          id={`${id}-body`}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={parentId ? 3 : 4}
          maxLength={3000}
          required
          autoFocus={autoFocus}
          placeholder={parentId ? "Write a reply…" : "Share a thought, a correction or a question…"}
          className="w-full resize-y rounded-lg border border-line bg-bg px-3 py-2.5 text-[0.9375rem] leading-relaxed text-fg placeholder:text-muted focus:border-fg focus:outline-none"
        />
        {err("body")}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor={`${id}-name`} className="mb-1 block text-xs font-semibold text-fg">
            Name <span className="text-accent">*</span>
          </label>
          <input id={`${id}-name`} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} maxLength={60} autoComplete="name" required className={input} />
          {err("name")}
        </div>
        <div>
          <label htmlFor={`${id}-email`} className="mb-1 block text-xs font-semibold text-fg">
            Email <span className="font-normal text-muted">(never shown)</span>
          </label>
          <input id={`${id}-email`} type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} maxLength={200} autoComplete="email" className={input} />
          {err("email")}
        </div>
        <div>
          <label htmlFor={`${id}-website`} className="mb-1 block text-xs font-semibold text-fg">
            Website <span className="font-normal text-muted">(optional)</span>
          </label>
          <input id={`${id}-website`} value={profile.website} onChange={(e) => setProfile({ ...profile, website: e.target.value })} maxLength={300} autoComplete="url" placeholder="github.com/you" className={input} />
          {err("website")}
        </div>
      </div>
      {/* Honeypot: hidden from people, irresistible to bots. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-company`}>Company</label>
        <input id={`${id}-company`} tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || !body.trim()} className="inline-flex h-9 items-center gap-2 rounded-lg bg-fg px-4 text-sm font-semibold text-bg transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50">
          {busy && <span aria-hidden className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />}
          {parentId ? "Post reply" : "Post comment"}
        </button>
        {onDone && (
          <button type="button" onClick={onDone} className="text-sm font-medium text-muted hover:text-fg">
            Cancel
          </button>
        )}
        <span className="text-xs text-muted">Be kind. Comments that break the rules may be removed.</span>
      </div>
      {message && (
        <p role={message.tone === "error" ? "alert" : "status"} className={cn("rounded-lg px-3 py-2 text-sm", message.tone === "ok" ? "bg-subtle text-fg" : "font-medium text-accent")}>
          {message.text}
        </p>
      )}
    </form>
  );
}

function CommentItem({ c, replies, onReply, replying, onCloseReply }: { c: PublicComment; replies?: PublicComment[]; onReply?: () => void; replying?: boolean; onCloseReply?: () => void }) {
  return (
    <li id={`comment-${c.id}`} className="scroll-mt-24">
      <article className="flex gap-3">
        <span aria-hidden className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold", c.isAuthor ? "bg-accent text-white" : "bg-subtle text-fg ring-1 ring-inset ring-line")}>
          {initials(c.name)}
        </span>
        <div className="min-w-0 flex-1">
          <header className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
            {c.website ? (
              <a href={c.website} target="_blank" rel="nofollow ugc noopener noreferrer" className="font-semibold text-fg hover:text-accent">
                {c.name}
              </a>
            ) : (
              <span className="font-semibold text-fg">{c.name}</span>
            )}
            {c.isAuthor && <span className="rounded-full bg-accent px-1.5 py-px text-[0.625rem] font-bold uppercase tracking-wide text-white">Author</span>}
            <time dateTime={c.createdAt} className="text-xs text-muted" title={new Date(c.createdAt).toLocaleString()}>
              {timeAgo(c.createdAt)}
            </time>
          </header>
          <p className="mt-1 whitespace-pre-line break-words text-[0.9375rem] leading-relaxed text-fg">
            <Linkified text={c.body} />
          </p>
          {onReply && !replying && (
            <button type="button" onClick={onReply} className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-fg">
              <I.Reply className="h-3.5 w-3.5" /> Reply
            </button>
          )}
          {replies && replies.length > 0 && (
            <ol className="mt-4 space-y-4 border-l-2 border-line pl-4">
              {replies.map((r) => (
                <CommentItem key={r.id} c={r} />
              ))}
            </ol>
          )}
          {replying && (
            <div className="mt-4 border-l-2 border-accent pl-4">
              <CommentForm parentId={c.id} onDone={onCloseReply} autoFocus />
            </div>
          )}
        </div>
      </article>
    </li>
  );
}

export function Comments() {
  const ctx = useEngagement();
  const [replyTo, setReplyTo] = useState<string | null>(null);
  if (!ctx) return null;
  const { data, error } = ctx;
  const comments = data?.comments ?? [];
  const top = comments.filter((c) => !c.parentId);
  const repliesOf = (id: string) => comments.filter((c) => c.parentId === id);

  return (
    <section id="comments" aria-labelledby="comments-heading" className="mt-14 scroll-mt-24 border-t border-line pt-10">
      <h2 id="comments-heading" className="mb-6 flex items-baseline gap-2 font-sans text-xl font-bold tracking-tight text-fg">
        Comments
        {data && <span className="text-base font-medium text-muted">{comments.length}</span>}
      </h2>

      <CommentForm />

      <div className="mt-10">
        {error ? (
          <p className="text-sm text-muted">Comments couldn’t be loaded right now.</p>
        ) : !data ? (
          <div className="space-y-4" aria-busy="true" aria-label="Loading comments">
            {[0, 1].map((i) => (
              <div key={i} className="flex animate-pulse gap-3">
                <div className="h-9 w-9 rounded-full bg-subtle" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-32 rounded bg-subtle" />
                  <div className="h-3 w-3/4 rounded bg-subtle" />
                </div>
              </div>
            ))}
          </div>
        ) : top.length === 0 ? (
          <p className="text-sm text-muted">No comments yet. Start the conversation.</p>
        ) : (
          <ol className="space-y-7">
            {top.map((c) => (
              <CommentItem key={c.id} c={c} replies={repliesOf(c.id)} onReply={() => setReplyTo(c.id)} replying={replyTo === c.id} onCloseReply={() => setReplyTo(null)} />
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
