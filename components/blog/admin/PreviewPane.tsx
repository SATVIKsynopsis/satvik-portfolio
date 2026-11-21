"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { I } from "../icons";

export type PreviewHandle = { push: (payload: unknown) => void };

/**
 * Renders the real article page in an iframe (so media queries behave like a phone or a
 * desktop) and streams unsaved changes into it via postMessage.
 */
const PreviewPane = forwardRef<PreviewHandle, { postId: string; className?: string }>(function PreviewPane({ postId, className }, ref) {
  const frame = useRef<HTMLIFrameElement>(null);
  const latest = useRef<unknown>(null);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");

  const send = () => {
    if (latest.current) frame.current?.contentWindow?.postMessage({ type: "blog-preview", post: latest.current }, window.location.origin);
  };

  // The preview page announces itself once its listener is mounted; reply with the latest state.
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.source === frame.current?.contentWindow && e.data?.type === "blog-preview-ready") send();
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  useImperativeHandle(ref, () => ({
    push: (payload) => {
      latest.current = payload;
      send();
    },
  }));

  return (
    <div className={cn("flex min-h-0 flex-col bg-subtle", className)}>
      <div className="flex items-center justify-between gap-2 border-b border-line bg-bg px-3 py-2">
        <span className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Live preview</span>
        <div className="flex gap-1" role="group" aria-label="Preview device">
          {(
            [
              ["desktop", "Desktop", I.Monitor],
              ["mobile", "Mobile", I.Phone],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              aria-pressed={device === id}
              onClick={() => setDevice(id)}
              className={cn("inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium", device === id ? "bg-fg text-bg" : "text-muted hover:text-fg")}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex min-h-0 flex-1 justify-center overflow-auto p-3">
        <iframe
          ref={frame}
          src={`/blog/admin/preview/${postId}?embed=1`}
          title="Article preview"
          onLoad={send}
          className={cn(
            "h-full min-h-[70vh] rounded-lg border border-line bg-bg shadow-lift transition-[width] duration-300",
            device === "mobile" ? "w-[390px] max-w-full" : "w-full",
          )}
        />
      </div>
    </div>
  );
});

export default PreviewPane;
