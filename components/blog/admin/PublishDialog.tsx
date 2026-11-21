"use client";

import { useEffect, useState } from "react";
import type { PostStatus } from "@/lib/blog/types";
import { cn } from "@/lib/utils";
import { I } from "../icons";
import { Button, Dialog } from "../ui";
import type { Meta } from "./MetaPanel";

const toLocalInput = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

type Props = {
  open: boolean;
  onClose: () => void;
  meta: Meta;
  status: PostStatus;
  publishedAt: string | null;
  hasChanges: boolean;
  slugWarning?: string;
  busy: "publish" | "unpublish" | null;
  onPublish: (publishedAt: string) => void;
  onUnpublish: () => void;
};

export default function PublishDialog({ open, onClose, meta, status, publishedAt, hasChanges, slugWarning, busy, onPublish, onUnpublish }: Props) {
  const [when, setWhen] = useState("");

  useEffect(() => {
    if (open) setWhen(toLocalInput(publishedAt ? new Date(publishedAt) : new Date()));
  }, [open, publishedAt]);

  const date = when ? new Date(when) : new Date();
  const future = date.getTime() > Date.now() + 60_000;
  const live = status !== "draft";

  const checks: { ok: boolean; label: string; required?: boolean }[] = [
    { ok: !!meta.title.trim(), label: "Title", required: true },
    { ok: !!meta.slug && !slugWarning, label: slugWarning ? `Slug: ${slugWarning.toLowerCase()}` : "URL slug", required: true },
    { ok: !!meta.author.trim(), label: "Author", required: true },
    { ok: !!meta.description.trim(), label: "Description (used in cards, search and social)" },
    { ok: !!meta.coverImage, label: "Cover image" },
    { ok: !meta.coverImage || !!meta.coverImage.alt.trim(), label: "Cover image alt text" },
    { ok: !!meta.category, label: "Category" },
    { ok: meta.tags.length > 0, label: "At least one tag" },
  ];
  const blocked = checks.some((c) => c.required && !c.ok);
  const action = future ? (live ? "Reschedule" : "Schedule") : live ? "Update live article" : "Publish now";

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={live ? "Update publication" : "Publish article"}
      footer={
        <>
          {live && (
            <Button variant="danger" onClick={onUnpublish} loading={busy === "unpublish"} className="mr-auto">
              Unpublish
            </Button>
          )}
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="accent" disabled={blocked} loading={busy === "publish"} onClick={() => onPublish(date.toISOString())}>
            <I.Send className="h-4 w-4" /> {action}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {live && (
          <p className="rounded-lg bg-subtle px-3 py-2 text-sm text-muted">
            {status === "scheduled" ? "This article is scheduled." : "This article is live."}{" "}
            {hasChanges ? "Your draft has changes that readers can’t see yet. Publishing updates the live version." : "The live version matches your draft."}
          </p>
        )}
        <div className="space-y-1.5">
          <label htmlFor="publish-at" className="text-[0.8125rem] font-semibold text-fg">
            Publication date
          </label>
          <input
            id="publish-at"
            type="datetime-local"
            value={when}
            onChange={(e) => setWhen(e.target.value)}
            className="h-9 w-full rounded-lg border border-line bg-bg px-3 text-sm text-fg focus:border-fg focus:outline-none"
          />
          <p className="text-xs text-muted">
            {future ? `Goes live automatically on ${date.toLocaleString()}.` : "Pick a future date to schedule, or a past date to backdate."}
          </p>
        </div>
        <ul className="space-y-1.5 text-sm" aria-label="Pre-publish checklist">
          {checks.map((c) => (
            <li key={c.label} className="flex items-center gap-2">
              <span className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[0.625rem] font-bold", c.ok ? "bg-[var(--st-pub-bg)] text-[var(--st-pub)]" : c.required ? "bg-accent text-white" : "bg-subtle text-muted ring-1 ring-inset ring-line")}>
                {c.ok ? "✓" : c.required ? "!" : "–"}
              </span>
              <span className={cn(c.ok ? "text-fg" : c.required ? "font-medium text-accent" : "text-muted")}>
                {c.label}
                {!c.ok && !c.required && " (recommended)"}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Dialog>
  );
}
