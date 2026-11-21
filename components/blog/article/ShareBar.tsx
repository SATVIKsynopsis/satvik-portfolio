"use client";

import { useEffect, useState } from "react";
import { LinkedInIcon, XIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { I } from "../icons";

const btn =
  "tip inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:border-fg hover:text-fg";

export default function ShareBar({ url, title, className, vertical }: { url: string; title: string; className?: string; vertical?: boolean }) {
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  useEffect(() => setCanShare("share" in navigator), []);
  const enc = encodeURIComponent;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const native = async () => {
    try {
      await navigator.share({ title, url });
    } catch {}
  };

  return (
    <div className={cn("flex items-center gap-2", vertical && "flex-col", className)} aria-label="Share this article" role="group">
      <a className={btn} data-tip="Share on X" aria-label="Share on X" target="_blank" rel="noopener noreferrer" href={`https://x.com/intent/post?text=${enc(title)}&url=${enc(url)}`}>
        <XIcon className="h-4 w-4" />
      </a>
      <a className={btn} data-tip="Share on LinkedIn" aria-label="Share on LinkedIn" target="_blank" rel="noopener noreferrer" href={`https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`}>
        <LinkedInIcon className="h-4 w-4" />
      </a>
      <a className={btn} data-tip="Share on Hacker News" aria-label="Share on Hacker News" target="_blank" rel="noopener noreferrer" href={`https://news.ycombinator.com/submitlink?u=${enc(url)}&t=${enc(title)}`}>
        <span className="text-[0.8rem] font-bold leading-none">Y</span>
      </a>
      <button type="button" onClick={copy} className={cn(btn, copied && "border-accent text-accent")} data-tip={copied ? "Copied!" : "Copy link"} aria-label={copied ? "Link copied" : "Copy link"}>
        {copied ? <I.Copy className="pop-in h-4 w-4" /> : <I.Link className="h-4 w-4" />}
      </button>
      {canShare && (
        <button type="button" onClick={native} className={cn(btn, "sm:hidden")} aria-label="More sharing options">
          <I.External className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
