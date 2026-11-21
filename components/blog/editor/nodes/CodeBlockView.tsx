"use client";

import { NodeViewContent, NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { useState } from "react";
import { LANGUAGES } from "@/lib/blog/highlight";
import { cn } from "@/lib/utils";
import { I } from "../../icons";
import { toast } from "../../ui";

const toggle = "inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors";

export default function CodeBlockView({ node, updateAttributes, deleteNode, editor }: ReactNodeViewProps) {
  const a = node.attrs as { language: string; filename: string; highlight: string; lineNumbers: boolean; wrap: boolean; diff: boolean };
  const [showOpts, setShowOpts] = useState(false);
  const editable = editor.isEditable;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(node.textContent);
      toast("Code copied");
    } catch {
      toast("Couldn’t access the clipboard", "error");
    }
  };

  const opt = (key: "lineNumbers" | "wrap" | "diff", label: string, Icon: (p: React.SVGProps<SVGSVGElement>) => JSX.Element) => (
    <button
      type="button"
      aria-pressed={a[key]}
      onClick={() => updateAttributes({ [key]: !a[key] })}
      className={cn(toggle, a[key] ? "bg-fg text-bg" : "text-muted hover:bg-subtle hover:text-fg")}
    >
      <Icon className="h-3.5 w-3.5" /> {label}
    </button>
  );

  return (
    <NodeViewWrapper className="code-block editor-code-block" data-wrap={a.wrap || undefined} data-diff={a.diff || undefined}>
      <div className="code-header" contentEditable={false}>
        <input
          value={a.filename ?? ""}
          onChange={(e) => updateAttributes({ filename: e.target.value })}
          placeholder="filename.rs (optional)"
          aria-label="File name"
          disabled={!editable}
          className="code-filename-input"
        />
        <span className="code-header-end">
          <select
            value={a.language || "plaintext"}
            onChange={(e) => updateAttributes({ language: e.target.value })}
            aria-label="Language"
            disabled={!editable}
            className="code-lang-select"
          >
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
          <button type="button" onClick={() => setShowOpts((s) => !s)} aria-expanded={showOpts} aria-label="Code block options" className={cn(toggle, showOpts ? "bg-subtle text-fg" : "text-muted hover:text-fg")}>
            <I.Settings className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={copy} aria-label="Copy code" className={cn(toggle, "text-muted hover:text-fg")}>
            <I.Copy className="h-3.5 w-3.5" />
          </button>
          {editable && (
            <button type="button" onClick={deleteNode} aria-label="Delete code block" className={cn(toggle, "text-muted hover:text-accent")}>
              <I.Trash className="h-3.5 w-3.5" />
            </button>
          )}
        </span>
      </div>
      {showOpts && (
        <div className="code-options" contentEditable={false}>
          {opt("lineNumbers", "Line numbers", I.Hash)}
          {opt("wrap", "Wrap lines", I.Wrap)}
          {opt("diff", "Diff (+/−)", I.Diff)}
          <label className="flex items-center gap-2 text-xs text-muted">
            Highlight lines
            <input
              value={a.highlight ?? ""}
              onChange={(e) => updateAttributes({ highlight: e.target.value.replace(/[^\d,\-\s]/g, "") })}
              placeholder="e.g. 2,5-7"
              className="h-7 w-28 rounded-md border border-line bg-bg px-2 font-mono text-xs text-fg focus:border-fg focus:outline-none"
            />
          </label>
        </div>
      )}
      <pre className="hljs">
        {/* @ts-expect-error NodeViewContent accepts any intrinsic element */}
        <NodeViewContent as="code" spellCheck={false} />
      </pre>
    </NodeViewWrapper>
  );
}
