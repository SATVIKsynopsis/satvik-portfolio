"use client";

import type { Editor } from "@tiptap/core";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { getStats, postStatus, sameFields, slugify } from "@/lib/blog/content";
import type { PostFields, PostRecord } from "@/lib/blog/types";
import { cn } from "@/lib/utils";
import ThemeToggle from "@/components/ThemeToggle";
import RichEditor from "../editor/RichEditor";
import { I } from "../icons";
import { Button, Dialog, toast } from "../ui";
import { ApiError, adminApi } from "./api";
import MetaPanel, { type Meta } from "./MetaPanel";
import PreviewPane, { type PreviewHandle } from "./PreviewPane";
import PublishDialog from "./PublishDialog";
import { StatusBadge } from "./PostList";

type SaveState = "saved" | "dirty" | "saving" | "error" | "offline" | "conflict";
type Backup = { fields: PostFields; savedAt: number };

const AUTOSAVE_MS = 1200;
const AUTOSAVE_MAX_WAIT_MS = 8000;
const backupKey = (id: string) => `blog-draft-backup:${id}`;

const splitFields = ({ content: _c, ...meta }: PostFields): Meta => meta; // eslint-disable-line @typescript-eslint/no-unused-vars

function readBackup(id: string): Backup | null {
  try {
    const raw = localStorage.getItem(backupKey(id));
    return raw ? (JSON.parse(raw) as Backup) : null;
  } catch {
    return null;
  }
}

function AutoTextarea({ value, onChange, className, onEnter, ...rest }: Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange"> & { value: string; onChange: (v: string) => void; onEnter?: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\n/g, " "))}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          onEnter?.();
        }
      }}
      className={cn("block w-full resize-none overflow-hidden bg-transparent focus:outline-none", className)}
      {...rest}
    />
  );
}

function relTime(d: Date | null, now: number) {
  if (!d) return "";
  const s = Math.round((now - d.getTime()) / 1000);
  if (s < 10) return "just now";
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export default function PostEditor({ initial, categories, tags }: { initial: PostRecord; categories: string[]; tags: string[] }) {
  const router = useRouter();
  const id = initial.id;

  const [record, setRecord] = useState(initial);
  const [meta, setMeta] = useState<Meta>(() => splitFields(initial.draft));
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [lastSaved, setLastSaved] = useState<Date | null>(new Date(initial.updatedAt));
  const [now, setNow] = useState(() => Date.now());
  const [warnings, setWarnings] = useState<Record<string, string>>({});
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [stats, setStats] = useState(() => getStats(initial.draft.content));
  const [view, setView] = useState<"write" | "split" | "preview">("write");
  const [panel, setPanel] = useState(false);
  const [focus, setFocus] = useState(false);
  const [recovery, setRecovery] = useState<Backup | null>(null);
  const [conflict, setConflict] = useState<PostRecord | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState<"publish" | "unpublish" | null>(null);

  const editor = useRef<Editor | null>(null);
  const preview = useRef<PreviewHandle>(null);
  const version = useRef(initial.version);
  const edits = useRef(0);
  const savedEdits = useRef(0);
  const firstDirtyAt = useRef<number | null>(null);
  const inflight = useRef<Promise<boolean> | null>(null);
  const followUp = useRef(false);
  const slugTouched = useRef(!!initial.draft.slug);
  const metaRef = useRef(meta);
  metaRef.current = meta;
  const timers = useRef<{ save?: ReturnType<typeof setTimeout>; backup?: ReturnType<typeof setTimeout>; side?: ReturnType<typeof setTimeout>; retry?: ReturnType<typeof setTimeout> }>({});

  const getFields = useCallback((): PostFields => ({ ...metaRef.current, content: editor.current?.getJSON() ?? record.draft.content }), [record.draft.content]);
  const isDirty = () => edits.current !== savedEdits.current;

  // ---------------- saving ----------------
  const save = useCallback(
    async (opts: { force?: boolean; manual?: boolean } = {}): Promise<boolean> => {
      clearTimeout(timers.current.save);
      // Strictly one request at a time: every waiter re-checks after waking, so two saves can
      // never be sent with the same version (which the server would reject as a conflict).
      while (inflight.current) await inflight.current;
      if (!opts.force && !isDirty()) {
        if (opts.manual) toast("All changes saved", "success");
        return true;
      }
      const at = edits.current;
      const fields = getFields();
      setSaveState("saving");

      const p = (async () => {
        try {
          const { post, warnings: w } = await adminApi.save(id, fields, version.current);
          version.current = post.version;
          savedEdits.current = at;
          setRecord(post);
          setWarnings(w);
          setIssues({});
          setLastSaved(new Date());
          if (!isDirty()) {
            firstDirtyAt.current = null;
            setSaveState("saved");
            try {
              localStorage.removeItem(backupKey(id));
            } catch {}
          } else setSaveState("dirty");
          if (opts.manual) toast("Saved", "success");
          return true;
        } catch (e) {
          const err = e as ApiError;
          if (err.status === 409) {
            setConflict((err.data.current as { post: PostRecord }).post);
            setSaveState("conflict");
          } else if (err.status === 422) {
            setIssues((err.data.issues as Record<string, string>) ?? {});
            setSaveState("error");
            toast(err.message, "error");
          } else {
            setSaveState(err.status === 0 ? "offline" : "error");
            if (opts.manual) toast(err.message, "error");
            clearTimeout(timers.current.retry);
            timers.current.retry = setTimeout(() => save(), 5000); // changes are safe in local backup meanwhile
          }
          return false;
        } finally {
          inflight.current = null;
        }
      })();
      inflight.current = p;
      return p;
    },
    [getFields, id],
  );

  const markDirty = useCallback(() => {
    edits.current++;
    firstDirtyAt.current ??= Date.now();
    setSaveState((s) => (s === "conflict" ? s : "dirty"));

    // Debounce while typing, but never postpone past the max wait. Once that deadline passes, keep the
    // already-scheduled save instead of firing one per keystroke; a save that's in flight
    // will pick up anything typed meanwhile on the next round.
    const waited = Date.now() - (firstDirtyAt.current ?? Date.now());
    if (waited <= AUTOSAVE_MAX_WAIT_MS || !timers.current.save) {
      clearTimeout(timers.current.save);
      timers.current.save = setTimeout(() => {
        timers.current.save = undefined;
        if (inflight.current) {
          // A save is already running: queue at most one follow-up, which saves whatever is newest.
          if (!followUp.current) {
            followUp.current = true;
            inflight.current.finally(() => {
              followUp.current = false;
              if (isDirty()) save();
            });
          }
          return;
        }
        save();
      }, waited > AUTOSAVE_MAX_WAIT_MS ? 0 : AUTOSAVE_MS);
    }

    clearTimeout(timers.current.backup);
    timers.current.backup = setTimeout(() => {
      try {
        localStorage.setItem(backupKey(id), JSON.stringify({ fields: getFields(), savedAt: Date.now() } satisfies Backup));
      } catch {}
    }, 400);

    clearTimeout(timers.current.side);
    timers.current.side = setTimeout(() => {
      const fields = getFields();
      const s = getStats(fields.content);
      setStats(s);
      preview.current?.push({ ...fields, ...s, publishedAt: record.publishedAt, updatedAt: new Date().toISOString() });
    }, 300);
  }, [getFields, id, save, record.publishedAt]);

  const patchMeta = useCallback(
    (patch: Partial<Meta>) => {
      setMeta((m) => {
        const next = { ...m, ...patch };
        if ("title" in patch && !slugTouched.current) next.slug = slugify(patch.title ?? "");
        metaRef.current = next;
        return next;
      });
      markDirty();
    },
    [markDirty],
  );

  // ---------------- lifecycle ----------------
  useEffect(() => {
    const b = readBackup(id);
    if (b && b.savedAt > Date.parse(initial.updatedAt) && !sameFields(b.fields, initial.draft)) setRecovery(b);
    else if (b) localStorage.removeItem(backupKey(id));
    setPanel(window.matchMedia("(min-width: 1280px)").matches);
    const tick = setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      clearInterval(tick);
      Object.values(timers.current).forEach((t) => clearTimeout(t));
    };
  }, [id, initial.updatedAt, initial.draft]);

  // Warn before closing the tab, and save when the tab is hidden.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty() || inflight.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    const onHide = () => document.visibilityState === "hidden" && isDirty() && save();
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [save]);

  // In-app navigation: flush the save first instead of silently dropping changes.
  useEffect(() => {
    const onClick = async (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey || !a.href.startsWith(location.origin) || a.href.includes("#")) return;
      if (!isDirty() && !inflight.current) return;
      e.preventDefault();
      e.stopPropagation();
      const ok = await save();
      if (ok || window.confirm("Your latest changes couldn’t be saved to the server (they’re kept on this device). Leave anyway?")) router.push(a.href);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [save, router]);

  // Global shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const m = e.metaKey || e.ctrlKey;
      if (m && e.key.toLowerCase() === "s") {
        e.preventDefault();
        save({ manual: true, force: saveState === "error" });
      } else if (m && e.shiftKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setFocus((f) => !f);
      } else if (m && e.shiftKey && e.key.toLowerCase() === "p") {
        e.preventDefault();
        setView((v) => (v === "write" ? "split" : "write"));
      } else if (e.key === "Escape" && focus && !document.querySelector("[role=dialog]")) setFocus(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save, focus, saveState]);

  useEffect(() => {
    if (focus) document.documentElement.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, [focus]);

  useEffect(() => {
    if (view !== "write") {
      const fields = getFields();
      setTimeout(() => preview.current?.push({ ...fields, ...getStats(fields.content), publishedAt: record.publishedAt, updatedAt: new Date().toISOString() }), 0);
    }
  }, [view, getFields, record.publishedAt]);

  // ---------------- actions ----------------
  const applyFields = (f: PostFields) => {
    setMeta(splitFields(f));
    metaRef.current = splitFields(f);
    editor.current?.commands.setContent(f.content, { emitUpdate: false });
    setStats(getStats(f.content));
  };

  const restoreBackup = () => {
    if (!recovery) return;
    applyFields(recovery.fields);
    setRecovery(null);
    markDirty();
    toast("Recovered your unsaved changes", "success");
  };

  const resolveConflict = async (keep: "mine" | "theirs") => {
    if (!conflict) return;
    version.current = conflict.version;
    if (keep === "theirs") {
      applyFields(conflict.draft);
      setRecord(conflict);
      savedEdits.current = edits.current;
      setSaveState("saved");
    } else {
      await save({ force: true });
    }
    setConflict(null);
  };

  const publish = async (publishedAt: string) => {
    setBusy("publish");
    try {
      if (!(await save())) throw new Error("Save failed. Fix the issues above and try again.");
      const { post } = await adminApi.publish(id, publishedAt);
      setRecord(post);
      setPublishOpen(false);
      toast(postStatus(post) === "scheduled" ? "Scheduled" : "Published", "success");
    } catch (e) {
      const err = e as ApiError;
      if (err.data?.issues) setIssues(err.data.issues as Record<string, string>);
      toast(err.message, "error");
    } finally {
      setBusy(null);
    }
  };

  const unpublish = async () => {
    setBusy("unpublish");
    try {
      const { post } = await adminApi.unpublish(id);
      setRecord(post);
      setPublishOpen(false);
      toast("Unpublished. The article is a draft again.", "success");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  };

  const duplicate = async () => {
    try {
      await save();
      const { post } = await adminApi.duplicate(id);
      toast("Duplicated. Opening the copy…", "success");
      router.push(`/blog/admin/edit/${post.id}`);
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  const remove = async () => {
    try {
      await adminApi.remove(id);
      savedEdits.current = edits.current;
      localStorage.removeItem(backupKey(id));
      router.replace("/blog/admin");
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  const status = postStatus(record);
  const hasChanges = !!record.published && !sameFields({ ...record.draft }, record.published);
  const stateLabel: Record<SaveState, string> = {
    saved: `Saved ${relTime(lastSaved, now)}`,
    dirty: "Unsaved changes",
    saving: "Saving…",
    error: "Couldn’t save",
    offline: "Offline · kept on this device",
    conflict: "Conflict",
  };

  return (
    <div className={cn("editor-page flex min-h-dvh flex-col bg-bg", focus && "is-focus")}>
      {/* ---------- Top bar ---------- */}
      <header className={cn("sticky top-0 z-40 border-b border-line bg-bg transition-opacity", focus && "opacity-0 hover:opacity-100 focus-within:opacity-100")}>
        <div className="flex h-14 items-center gap-2 px-3 sm:px-5">
          <Link href="/blog/admin" className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-sm font-medium text-muted hover:bg-subtle hover:text-fg" aria-label="Back to articles">
            <I.ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Articles</span>
          </Link>
          <span className="hidden h-5 w-px bg-line sm:block" />
          <StatusBadge status={status} changes={hasChanges} />
          <span
            className={cn("ml-1 hidden truncate text-xs sm:inline", saveState === "error" || saveState === "conflict" ? "font-semibold text-accent" : "text-muted")}
            aria-live="polite"
          >
            {stateLabel[saveState]}
          </span>

          <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
            <div className="hidden items-center rounded-lg border border-line p-0.5 md:flex" role="group" aria-label="View">
              {(
                [
                  ["write", "Write"],
                  ["split", "Split"],
                  ["preview", "Preview"],
                ] as const
              ).map(([v, label]) => (
                <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cn("h-7 rounded-md px-2.5 text-xs font-semibold", view === v ? "bg-fg text-bg" : "text-muted hover:text-fg")}>
                  {label}
                </button>
              ))}
            </div>
            <Button size="sm" variant="ghost" className="md:hidden" onClick={() => setView((v) => (v === "preview" ? "write" : "preview"))} aria-label="Toggle preview">
              <I.Eye className="h-4 w-4" />
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setFocus((f) => !f)} aria-label={focus ? "Exit full-screen" : "Full-screen writing"} title="Full-screen (⌘⇧F)">
              {focus ? <I.Minimize className="h-4 w-4" /> : <I.Maximize className="h-4 w-4" />}
            </Button>
            <Button size="sm" variant="ghost" aria-pressed={panel} onClick={() => setPanel((p) => !p)} aria-label="Article settings" title="Article settings">
              <I.Settings className="h-4 w-4" />
            </Button>
            <span className="hidden sm:block">
              <ThemeToggle />
            </span>
            <Button size="sm" onClick={() => save({ manual: true, force: saveState === "error" })} loading={saveState === "saving"} title="Save (⌘S)">
              <I.Save className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Save</span>
            </Button>
            <Button size="sm" variant="accent" onClick={() => setPublishOpen(true)}>
              <I.Send className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{status === "draft" ? "Publish" : hasChanges ? "Update" : "Published"}</span>
            </Button>
          </div>
        </div>
      </header>

      {recovery && (
        <div role="alert" className="flex flex-wrap items-center justify-center gap-3 border-b border-line bg-subtle px-4 py-2.5 text-sm">
          <span className="text-fg">
            Unsaved changes from <strong>{new Date(recovery.savedAt).toLocaleString()}</strong> were found on this device.
          </span>
          <Button size="sm" variant="primary" onClick={restoreBackup}>
            Restore them
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              localStorage.removeItem(backupKey(id));
              setRecovery(null);
            }}
          >
            Discard
          </Button>
        </div>
      )}

      {/* ---------- Body ---------- */}
      <div className="flex min-h-0 flex-1">
        <main className={cn("min-w-0 flex-1", view === "preview" && "hidden", view === "split" && "hidden lg:block lg:w-1/2 lg:flex-none")}>
          <div className={cn("mx-auto px-5 pb-32 pt-10 sm:px-8", view === "split" ? "max-w-[46rem]" : "max-w-[50rem]", focus && "pt-20")}>
            <AutoTextarea
              value={meta.title}
              onChange={(v) => patchMeta({ title: v })}
              onEnter={() => document.getElementById("subtitle-input")?.focus()}
              placeholder="Article title"
              aria-label="Title"
              maxLength={200}
              className="font-serif text-[clamp(2rem,4.5vw,3rem)] font-semibold leading-[1.1] tracking-[-0.025em] text-fg placeholder:text-line"
            />
            {issues.title && <p className="mt-1 text-xs font-medium text-accent">{issues.title}</p>}
            <AutoTextarea
              id="subtitle-input"
              value={meta.subtitle}
              onChange={(v) => patchMeta({ subtitle: v })}
              onEnter={() => {
                // Focus synchronously (commands.focus waits a frame, so fast typing would land in the subtitle).
                const e = editor.current;
                if (!e) return;
                e.view.focus();
                e.commands.setTextSelection(1);
              }}
              placeholder="Add a subtitle…"
              aria-label="Subtitle"
              maxLength={300}
              className="font-serif mt-4 text-[1.3125rem] leading-[1.5] text-muted placeholder:text-line"
            />
            <div className="mt-8">
              <RichEditor
                initialContent={initial.draft.content}
                onReady={(e) => (editor.current = e)}
                onUpdate={markDirty}
              />
              {issues.content && <p className="mt-3 text-sm font-medium text-accent">{issues.content}</p>}
            </div>
          </div>
        </main>

        {view !== "write" && <PreviewPane ref={preview} postId={id} className={cn("sticky top-14 h-[calc(100dvh-3.5rem)] flex-1", view === "split" && "border-l border-line")} />}

        {panel && !focus && (
          <aside className="editor-meta-panel fixed inset-y-0 right-0 z-50 w-full max-w-sm overflow-y-auto border-l border-line bg-bg p-5 shadow-2xl xl:sticky xl:top-14 xl:z-auto xl:h-[calc(100dvh-3.5rem)] xl:shadow-none" aria-label="Article settings">
            <div className="mb-5 flex items-center justify-between xl:hidden">
              <h2 className="font-semibold text-fg">Article settings</h2>
              <Button size="sm" variant="ghost" onClick={() => setPanel(false)} aria-label="Close settings">
                <I.X className="h-4 w-4" />
              </Button>
            </div>
            <MetaPanel
              meta={meta}
              onChange={patchMeta}
              onSlugTouched={() => (slugTouched.current = true)}
              issues={issues}
              warnings={warnings}
              categories={categories}
              tags={tags}
              onDuplicate={duplicate}
              onDelete={() => setDeleteOpen(true)}
            />
          </aside>
        )}
      </div>

      {/* ---------- Status bar ---------- */}
      <footer className={cn("sticky bottom-0 z-30 flex items-center gap-4 border-t border-line bg-bg px-5 py-1.5 text-xs text-muted", focus && "opacity-0 hover:opacity-100")}>
        <span>{stats.wordCount.toLocaleString()} words</span>
        <span>{stats.characters.toLocaleString()} characters</span>
        <span>{stats.readingMinutes} min read</span>
        {stats.codeLines > 0 && <span className="hidden sm:inline">{stats.codeLines} lines of code</span>}
        <span className="ml-auto sm:hidden">{stateLabel[saveState]}</span>
      </footer>

      <PublishDialog
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        meta={meta}
        status={status}
        publishedAt={record.publishedAt}
        hasChanges={hasChanges || isDirty()}
        slugWarning={warnings.slug}
        busy={busy}
        onPublish={publish}
        onUnpublish={unpublish}
      />

      <Dialog
        open={!!conflict}
        onClose={() => {}}
        title="This article changed elsewhere"
        footer={
          <>
            <Button onClick={() => resolveConflict("theirs")}>Load the other version</Button>
            <Button variant="primary" onClick={() => resolveConflict("mine")}>
              Keep mine &amp; overwrite
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-muted">
          A newer version was saved from another tab or device at{" "}
          <strong className="text-fg">{conflict ? new Date(conflict.updatedAt).toLocaleString() : ""}</strong>. Choose which version to keep. Your current
          text is also backed up on this device.
        </p>
      </Dialog>

      <Dialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete article?"
        footer={
          <>
            <Button onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="accent" onClick={remove}>
              Delete permanently
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">This removes the draft{status !== "draft" ? " and the live article" : ""}. It can’t be undone.</p>
      </Dialog>
    </div>
  );
}
