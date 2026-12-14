"use client";

import { useEffect } from "react";

const TTL_MS = 24 * 60 * 60 * 1000;

function send(body: Record<string, string>) {
  fetch("/api/resources/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true }).catch(() => {});
}

/** Sends at most once per browser per day for the same `key`. */
function sendDaily(key: string, body: Record<string, string>) {
  const k = `library-${key}`;
  try {
    if (Date.now() - Number(localStorage.getItem(k) ?? 0) < TTL_MS) return;
    localStorage.setItem(k, String(Date.now()));
  } catch {}
  send(body);
}

export function trackSearch(q: string) {
  const term = q.trim().toLowerCase();
  if (term.length > 1) sendDaily(`search:${term}`, { event: "search", q: term });
}

/**
 * Feeds the resource insights in the admin. Counts the visit, the resource page if there is one,
 * and clicks on any link marked with data-track-resource or data-track-post.
 */
export default function LibraryTracker({ resourceId }: { resourceId?: string }) {
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    sendDaily("visit", { event: "visit", ref: document.referrer, utm: p.get("utm_source") || p.get("ref") || "" });
    if (resourceId) sendDaily(`open:${resourceId}`, { event: "open", id: resourceId });
  }, [resourceId]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.type === "auxclick" && e.button !== 1) return; // middle click opens a tab; right click doesn't
      const a = (e.target as Element).closest?.<HTMLElement>("[data-track-resource], [data-track-post]");
      if (!a) return;
      const { trackResource: id, trackFrom: from = "", trackPost: slug } = a.dataset;
      if (id) sendDaily(`click:${id}`, { event: "click", id, from });
      else if (slug) sendDaily(`post:${slug}`, { event: "post", slug });
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("auxclick", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("auxclick", onClick, true);
    };
  }, []);

  return null;
}
