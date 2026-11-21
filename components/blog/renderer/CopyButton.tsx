"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

export default function CopyButton({ text, label = "Copy code", className }: { text: string; label?: string; className?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 1800);
  };

  return (
    <button
      type="button"
      onClick={copy}
      className={cn("copy-btn", className)}
      aria-label={state === "copied" ? "Copied" : label}
      title={state === "failed" ? "Copy failed" : label}
    >
      {state === "copied" ? <CheckIcon className="pop-in h-3.5 w-3.5" /> : <CopyIcon className="h-3.5 w-3.5" />}
      <span className="copy-btn-label">{state === "copied" ? "Copied" : state === "failed" ? "Failed" : "Copy"}</span>
      <span className="sr-only" aria-live="polite">
        {state === "copied" ? "Copied to clipboard" : ""}
      </span>
    </button>
  );
}
