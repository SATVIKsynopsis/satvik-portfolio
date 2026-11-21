"use client";

import { useEffect, useRef, useState } from "react";

// The embed runs in a sandboxed iframe WITHOUT allow-same-origin: its scripts execute in an
// opaque origin and can't read cookies, storage or the page DOM. It may only report its height.
const RESIZE_SCRIPT = `<script>(function(){function s(){parent.postMessage({__embedHeight:document.documentElement.scrollHeight},"*")}addEventListener("load",s);new ResizeObserver(s).observe(document.documentElement)})()</script>`;

const BASE_STYLE = `<style>html,body{margin:0;font-family:ui-sans-serif,system-ui,sans-serif;color:#1a1a1a;background:transparent}@media (prefers-color-scheme:dark){html,body{color:#e5e5e5}}</style>`;

export default function HtmlEmbed({ html, height = 320, title = "Embedded content" }: { html: string; height?: number; title?: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [h, setH] = useState(height);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== ref.current?.contentWindow) return;
      const v = (e.data as { __embedHeight?: unknown })?.__embedHeight;
      if (typeof v === "number" && v > 0) setH(Math.min(Math.max(v, 40), 4000));
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  return (
    <iframe
      ref={ref}
      title={title}
      className="html-embed"
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
      referrerPolicy="no-referrer"
      loading="lazy"
      srcDoc={`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${BASE_STYLE}</head><body>${html}${RESIZE_SCRIPT}</body></html>`}
      style={{ height: h }}
    />
  );
}
