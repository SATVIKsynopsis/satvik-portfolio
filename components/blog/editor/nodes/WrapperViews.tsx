"use client";

import { NodeViewContent, NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { CALLOUT_VARIANTS } from "@/lib/blog/schema";
import { cn } from "@/lib/utils";
import { I } from "../../icons";

const LABELS: Record<string, string> = { info: "Info", tip: "Tip", success: "Success", warning: "Warning", danger: "Danger", note: "Note" };

export function CalloutView({ node, updateAttributes, editor }: ReactNodeViewProps) {
  const variant = String(node.attrs.variant || "info");
  return (
    <NodeViewWrapper as="aside" className="callout editor-callout" data-variant={variant}>
      <span className="callout-icon" aria-hidden contentEditable={false} />
      <div className="callout-body">
        <NodeViewContent />
      </div>
      {editor.isEditable && (
        <div className="editor-callout-picker" contentEditable={false}>
          {CALLOUT_VARIANTS.map((v) => (
            <button
              key={v}
              type="button"
              data-variant={v}
              aria-pressed={v === variant}
              onClick={() => updateAttributes({ variant: v })}
              className={cn("editor-callout-swatch", v === variant && "is-active")}
            >
              {LABELS[v]}
            </button>
          ))}
        </div>
      )}
    </NodeViewWrapper>
  );
}

export function DetailsView({ node, updateAttributes, editor }: ReactNodeViewProps) {
  const a = node.attrs as { summary: string; open: boolean };
  return (
    <NodeViewWrapper className="details-block editor-details">
      <div className="editor-details-summary" contentEditable={false}>
        <I.ChevronDown className="h-4 w-4 shrink-0 text-muted" />
        <input
          value={a.summary}
          onChange={(e) => updateAttributes({ summary: e.target.value })}
          placeholder="Summary shown when collapsed"
          aria-label="Collapsible section title"
          disabled={!editor.isEditable}
          className="min-w-0 flex-1 bg-transparent font-semibold text-fg focus:outline-none"
        />
        <label className="flex shrink-0 items-center gap-1.5 text-xs font-normal text-muted">
          <input type="checkbox" checked={!!a.open} onChange={(e) => updateAttributes({ open: e.target.checked })} disabled={!editor.isEditable} />
          Open by default
        </label>
      </div>
      <div className="details-body">
        <NodeViewContent />
      </div>
    </NodeViewWrapper>
  );
}
