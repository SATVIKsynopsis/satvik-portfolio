"use client";

// Node views for atomic blocks: equations, diagrams, embeds, HTML and attachments.
// Each shows a rendered preview and switches to an inline editor when selected or empty.
import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { resolveEmbed, EMBED_PROVIDERS } from "@/lib/blog/embeds";
import { safeUrl } from "@/lib/blog/content";
import { cn } from "@/lib/utils";
import { I } from "../../icons";
import { renderMath, formatBytes } from "../../renderer/ArticleContent";
import HtmlEmbed from "../../renderer/HtmlEmbed";
import Mermaid from "../../renderer/Mermaid";
import { Spinner, toast } from "../../ui";
import { pickFile, uploadFile } from "../upload";

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function BlockShell({
  label,
  icon,
  selected,
  editing,
  onEdit,
  onDelete,
  editable,
  children,
  className,
}: {
  label: string;
  icon: React.ReactNode;
  selected: boolean;
  editing: boolean;
  onEdit: () => void;
  onDelete: () => void;
  editable: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <NodeViewWrapper className={cn("editor-atom", selected && "is-selected", editing && "is-editing", className)}>
      <div className="editor-atom-bar" contentEditable={false} data-drag-handle>
        <span className="flex items-center gap-1.5">
          <I.Grip className="h-3.5 w-3.5 cursor-grab opacity-60" />
          {icon}
          {label}
        </span>
        {editable && (
          <span className="flex items-center gap-1">
            <button type="button" className="editor-node-btn" onClick={onEdit} aria-pressed={editing}>
              {editing ? "Done" : "Edit"}
            </button>
            <button type="button" className="editor-node-btn hover:text-accent" onClick={onDelete} aria-label={`Delete ${label}`}>
              <I.Trash className="h-3.5 w-3.5" />
            </button>
          </span>
        )}
      </div>
      {children}
    </NodeViewWrapper>
  );
}

const textarea = "w-full resize-y rounded-lg border border-line bg-bg p-3 font-mono text-[0.8125rem] leading-relaxed text-fg focus:border-fg focus:outline-none";

// ---------------- Math ----------------

export function MathBlockView({ node, updateAttributes, deleteNode, selected, editor }: ReactNodeViewProps) {
  const latex = String(node.attrs.latex ?? "");
  const [editing, setEditing] = useState(!latex);
  const html = useMemo(() => (latex ? renderMath(latex, true) : ""), [latex]);
  return (
    <BlockShell label="Equation" icon={<I.Sigma className="h-3.5 w-3.5" />} selected={selected} editing={editing} onEdit={() => setEditing((e) => !e)} onDelete={deleteNode} editable={editor.isEditable}>
      {editing && (
        <div contentEditable={false} className="mb-3">
          <textarea
            autoFocus
            rows={3}
            value={latex}
            onChange={(e) => updateAttributes({ latex: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) setEditing(false);
            }}
            placeholder={"\\int_0^\\infty e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}"}
            className={textarea}
            aria-label="LaTeX source"
          />
          <p className="mt-1 text-xs text-muted">LaTeX (KaTeX). ⌘/Ctrl + Enter to finish.</p>
        </div>
      )}
      {html ? (
        <div className="math-block" onDoubleClick={() => setEditing(true)} dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <p className="py-4 text-center text-sm text-muted">Empty equation</p>
      )}
    </BlockShell>
  );
}

export function MathInlineView({ node, updateAttributes, deleteNode, selected, editor }: ReactNodeViewProps) {
  const latex = String(node.attrs.latex ?? "");
  const [editing, setEditing] = useState(!latex);
  const [draft, setDraft] = useState(latex);
  const html = useMemo(() => (latex ? renderMath(latex, false) : ""), [latex]);

  useEffect(() => {
    if (selected && editor.isEditable) {
      setDraft(latex);
      setEditing(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  const commit = () => {
    if (!draft.trim()) deleteNode();
    else updateAttributes({ latex: draft });
    setEditing(false);
    editor.commands.focus();
  };

  return (
    <NodeViewWrapper as="span" className={cn("math-inline editor-math-inline", selected && "is-selected")}>
      {html ? <span dangerouslySetInnerHTML={{ __html: html }} onClick={() => setEditing(true)} /> : <span className="text-muted">𝑥</span>}
      {editing && editor.isEditable && (
        <span className="editor-inline-pop" contentEditable={false}>
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commit();
              }
              if (e.key === "Escape") {
                setDraft(latex);
                setEditing(false);
              }
            }}
            onBlur={commit}
            placeholder="E = mc^2"
            aria-label="Inline LaTeX"
            className="h-8 w-56 rounded-md border border-line bg-bg px-2 font-mono text-xs text-fg focus:border-fg focus:outline-none"
          />
        </span>
      )}
    </NodeViewWrapper>
  );
}

// ---------------- Mermaid ----------------

const MERMAID_TEMPLATE = `flowchart LR
  Source --> Lexer --> Parser --> AST
  AST --> HIR --> MIR --> LLVM[LLVM IR]`;

export function MermaidView({ node, updateAttributes, deleteNode, selected, editor }: ReactNodeViewProps) {
  const code = String(node.attrs.code ?? "");
  const [editing, setEditing] = useState(!code);
  const preview = useDebounced(code, 400);

  useEffect(() => {
    if (!code) updateAttributes({ code: MERMAID_TEMPLATE });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <BlockShell label="Mermaid diagram" icon={<I.Diagram className="h-3.5 w-3.5" />} selected={selected} editing={editing} onEdit={() => setEditing((e) => !e)} onDelete={deleteNode} editable={editor.isEditable}>
      <div className={cn(editing && "grid gap-3 lg:grid-cols-2")}>
        {editing && (
          <div contentEditable={false}>
            <textarea rows={Math.max(6, code.split("\n").length + 1)} value={code} onChange={(e) => updateAttributes({ code: e.target.value })} className={textarea} spellCheck={false} aria-label="Mermaid source" />
            <p className="mt-1 text-xs text-muted">
              Mermaid syntax: flowchart, sequenceDiagram, classDiagram, stateDiagram, erDiagram, gantt…
            </p>
          </div>
        )}
        <div onDoubleClick={() => setEditing(true)}>{preview ? <Mermaid code={preview} /> : null}</div>
      </div>
    </BlockShell>
  );
}

// ---------------- Embeds ----------------

export function EmbedView({ node, updateAttributes, deleteNode, selected, editor }: ReactNodeViewProps) {
  const a = node.attrs as { url: string; title: string; description: string; image: string; siteName: string; caption: string };
  const [input, setInput] = useState(a.url);
  const [loading, setLoading] = useState(false);
  const embed = a.url ? resolveEmbed(a.url) : null;

  const apply = async () => {
    const url = safeUrl(input, { relative: false, mailto: false });
    if (!url) return toast("Enter a valid http(s) URL", "error");
    if (resolveEmbed(url)) return updateAttributes({ url, title: "", description: "", image: "", siteName: "" });
    setLoading(true);
    try {
      const res = await fetch("/api/blog/admin/link-preview", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
      const meta = await res.json();
      if (!res.ok) throw new Error(meta.error);
      updateAttributes({ url, title: meta.title ?? "", description: meta.description ?? "", image: meta.image ?? "", siteName: meta.siteName ?? "" });
    } catch (e) {
      updateAttributes({ url, title: url, description: "", image: "", siteName: new URL(url).hostname });
      toast(`Couldn’t fetch a preview: ${(e as Error).message || "network error"}`, "error");
    } finally {
      setLoading(false);
    }
  };

  if (!a.url) {
    return (
      <NodeViewWrapper className="editor-placeholder-block" data-drag-handle>
        <div className="flex flex-col items-center gap-3 text-center" contentEditable={false}>
          <I.Globe className="h-6 w-6 text-muted" />
          <p className="text-sm text-muted">Paste a link. {EMBED_PROVIDERS} embed inline; anything else becomes a link card.</p>
          <div className="flex w-full max-w-md gap-2">
            <input autoFocus value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), apply())} placeholder="https://www.youtube.com/watch?v=…" aria-label="Embed URL" className="h-9 flex-1 rounded-md border border-line bg-bg px-3 text-sm focus:border-fg focus:outline-none" />
            <button type="button" className="editor-chip-btn h-9" onClick={apply} disabled={loading}>
              {loading ? <Spinner /> : "Embed"}
            </button>
          </div>
          <button type="button" onClick={deleteNode} className="text-xs text-muted hover:text-accent">
            Remove block
          </button>
        </div>
      </NodeViewWrapper>
    );
  }

  return (
    <BlockShell label={embed ? embed.label : "Link card"} icon={embed ? <I.Video className="h-3.5 w-3.5" /> : <I.Globe className="h-3.5 w-3.5" />} selected={selected} editing={false} onEdit={() => updateAttributes({ url: "" })} onDelete={deleteNode} editable={editor.isEditable}>
      <figure className="article-embed !my-0">
        {embed ? (
          <div className="embed-frame" style={{ aspectRatio: String(embed.aspect) }}>
            <iframe src={embed.src} title={`${embed.label} embed`} loading="lazy" sandbox="allow-scripts allow-same-origin allow-popups allow-presentation" allowFullScreen />
          </div>
        ) : (
          <div className="bookmark">
            <span className="bookmark-body">
              <span className="bookmark-title">{a.title || a.url}</span>
              {a.description && <span className="bookmark-desc">{a.description}</span>}
              <span className="bookmark-site">{a.siteName}</span>
            </span>
            {a.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="bookmark-image" src={a.image} alt="" />
            )}
          </div>
        )}
        <figcaption contentEditable={false}>
          <input value={a.caption ?? ""} onChange={(e) => updateAttributes({ caption: e.target.value })} placeholder="Add a caption…" aria-label="Caption" className="w-full bg-transparent text-center focus:outline-none" />
        </figcaption>
      </figure>
    </BlockShell>
  );
}

// ---------------- HTML ----------------

export function HtmlEmbedView({ node, updateAttributes, deleteNode, selected, editor }: ReactNodeViewProps) {
  const a = node.attrs as { html: string; height: number; title: string };
  const [editing, setEditing] = useState(!a.html);
  const preview = useDebounced(a.html, 500);
  return (
    <BlockShell label="HTML embed (sandboxed)" icon={<I.Html className="h-3.5 w-3.5" />} selected={selected} editing={editing} onEdit={() => setEditing((e) => !e)} onDelete={deleteNode} editable={editor.isEditable}>
      {editing && (
        <div contentEditable={false} className="mb-3 space-y-2">
          <textarea rows={8} value={a.html} onChange={(e) => updateAttributes({ html: e.target.value })} placeholder={'<div id="demo"></div>\n<script>document.getElementById("demo").textContent = "Hello"</script>'} className={textarea} spellCheck={false} aria-label="HTML source" />
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
            <label className="flex items-center gap-2">
              Title
              <input value={a.title} onChange={(e) => updateAttributes({ title: e.target.value })} className="h-7 w-48 rounded-md border border-line bg-bg px-2 text-xs text-fg focus:border-fg focus:outline-none" />
            </label>
            <label className="flex items-center gap-2">
              Min height
              <input type="number" min={40} max={2000} value={a.height} onChange={(e) => updateAttributes({ height: Number(e.target.value) || 320 })} className="h-7 w-20 rounded-md border border-line bg-bg px-2 text-xs text-fg focus:border-fg focus:outline-none" />
            </label>
            <span>Runs in an isolated sandbox: no access to cookies, storage or this page.</span>
          </div>
        </div>
      )}
      {preview ? <HtmlEmbed html={preview} height={a.height} title={a.title} /> : <p className="py-4 text-center text-sm text-muted">Empty HTML block</p>}
    </BlockShell>
  );
}

// ---------------- Attachments ----------------

export function AttachmentView({ node, updateAttributes, deleteNode, selected, editor }: ReactNodeViewProps) {
  const a = node.attrs as { url: string; name: string; size: number; mimeType: string };
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  const upload = async () => {
    const file = await pickFile(".pdf,.zip,.gz,.tar,.json,.txt,.md,.csv,image/*");
    if (!file) return;
    setBusy(true);
    try {
      const r = await uploadFile(file, "file");
      updateAttributes({ url: r.url, name: r.name, size: r.size, mimeType: r.mimeType });
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!a.url && !started.current) {
      started.current = true;
      upload();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <NodeViewWrapper className={cn("editor-atom-plain", selected && "is-selected")} data-drag-handle>
      {a.url ? (
        <div className="attachment" contentEditable={false}>
          <span className="attachment-icon" aria-hidden />
          <input value={a.name} onChange={(e) => updateAttributes({ name: e.target.value })} aria-label="File name" className="attachment-name min-w-0 flex-1 bg-transparent focus:outline-none" />
          {a.size > 0 && <span className="attachment-size">{formatBytes(a.size)}</span>}
          {editor.isEditable && (
            <>
              <button type="button" className="editor-node-btn" onClick={upload} aria-label="Replace file">
                <I.Upload className="h-3.5 w-3.5" />
              </button>
              <button type="button" className="editor-node-btn hover:text-accent" onClick={deleteNode} aria-label="Delete attachment">
                <I.Trash className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="editor-placeholder-block !my-0" contentEditable={false}>
          <div className="flex items-center justify-center gap-3">
            {busy ? (
              <span className="flex items-center gap-2 text-sm text-muted">
                <Spinner /> Uploading…
              </span>
            ) : (
              <>
                <button type="button" className="editor-chip-btn" onClick={upload}>
                  <I.Paperclip className="h-3.5 w-3.5" /> Choose file
                </button>
                <span className="text-xs text-muted">PDF, ZIP, text, CSV, JSON or images · max 4 MB</span>
                <button type="button" onClick={deleteNode} className="text-xs text-muted hover:text-accent">
                  Remove
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </NodeViewWrapper>
  );
}
