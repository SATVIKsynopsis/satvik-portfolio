"use client";

import { useEffect } from "react";

const TTL_MS = 24 * 60 * 60 * 1000;
const IDLE_MS = 60_000; // no scroll/key/pointer activity for a minute = not reading

/**
 * Reports two reading milestones for Insights, at most once per article per browser per day:
 *  - "read":  ≥ 30 s of active time on the page (tab visible, not idle) and scrolled ≥ 25% of the article.
 *  - "full":  reached the end of the article with active time ≥ 40% of the estimated reading time
 *             (min 30 s), so scrolling straight to the bottom doesn't count as reading it.
 */
export default function ReadTracker({ postId, readingMinutes }: { postId: string; readingMinutes: number }) {
  useEffect(() => {
    const body = document.getElementById("article-body");
    const end = document.querySelector("[data-article-end]");
    if (!body || !end) return;

    const key = (k: string) => `blog-${k}:${postId}`;
    const sentToday = (k: string) => {
      try {
        return Date.now() - Number(localStorage.getItem(key(k)) ?? 0) < TTL_MS;
      } catch {
        return false;
      }
    };
    const sent = { read: sentToday("read"), full: sentToday("full") };
    if (sent.read && sent.full) return;

    const fullAfter = Math.max(30, readingMinutes * 60 * 0.4);
    let active = 0;
    let lastActivity = Date.now();
    let maxDepth = 0;
    let reachedEnd = false;

    const send = (kind: "read" | "full") => {
      if (sent[kind]) return;
      sent[kind] = true;
      try {
        localStorage.setItem(key(kind), String(Date.now()));
      } catch {}
      fetch(`/api/blog/posts/${postId}/read`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind }), keepalive: true }).catch(() => {});
    };

    const check = () => {
      if (!sent.read && active >= 30 && maxDepth >= 0.25) send("read");
      if (!sent.full && reachedEnd && active >= fullAfter) {
        send("read");
        send("full");
      }
    };

    const onScroll = () => {
      lastActivity = Date.now();
      const r = body.getBoundingClientRect();
      const depth = Math.min(1, Math.max(0, (window.innerHeight - r.top) / Math.max(1, r.height)));
      maxDepth = Math.max(maxDepth, depth);
    };
    const onActivity = () => (lastActivity = Date.now());

    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        reachedEnd = true;
        check();
      }
    });
    io.observe(end);

    const tick = setInterval(() => {
      if (document.visibilityState === "visible" && Date.now() - lastActivity < IDLE_MS) active++;
      check();
    }, 1000);

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const opts = { passive: true } as const;
    for (const ev of ["keydown", "pointermove", "pointerdown", "wheel", "touchstart"]) window.addEventListener(ev, onActivity, opts);
    return () => {
      clearInterval(tick);
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      for (const ev of ["keydown", "pointermove", "pointerdown", "wheel", "touchstart"]) window.removeEventListener(ev, onActivity);
    };
  }, [postId, readingMinutes]);

  return null;
}
