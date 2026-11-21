"use client";

import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { useRef, useState } from "react";
import { safeUrl } from "@/lib/blog/content";
import { cn } from "@/lib/utils";
import { I } from "../../icons";
import { Spinner, toast } from "../../ui";
import { IMAGE_ACCEPT, pickFile, uploadFile } from "../upload";

const ALIGNS = [
  { v: "left", label: "Float left", Icon: I.AlignLeft },
  { v: "center", label: "Centered", Icon: I.AlignCenter },
  { v: "right", label: "Float right", Icon: I.AlignRight },
  { v: "wide", label: "Wide", Icon: I.Columns },
  { v: "full", label: "Full width", Icon: I.Maximize },
] as const;

export default function ImageView({ node, updateAttributes, deleteNode, selected, editor }: ReactNodeViewProps) {
  const a = node.attrs as { src: string; alt: string; caption: string; width: number; align: string; naturalWidth: number | null; naturalHeight: number | null };
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState("");
  const figure = useRef<HTMLElement>(null);
  const editable = editor.isEditable;

  const upload = async (file: File | null) => {
    if (!file) return;
    setBusy(true);
    try {
      const r = await uploadFile(file, "image");
      updateAttributes({ src: r.url, naturalWidth: r.width ?? null, naturalHeight: r.height ?? null, alt: a.alt || file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ") });
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  const fromUrl = () => {
    const src = safeUrl(url, { mailto: false });
    if (!src) return toast("Enter a valid image URL (https://…)", "error");
    const img = new Image();
    img.onload = () => updateAttributes({ src, naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight });
    img.onerror = () => toast("That URL didn’t load as an image", "error");
    img.src = src;
  };

  // Drag the corner handle to resize; width is stored as a percentage of the column.
  const startResize = (e: React.PointerEvent) => {
    e.preventDefault();
    const el = figure.current;
    const column = el?.parentElement?.closest(".ProseMirror") as HTMLElement | null;
    if (!el || !column) return;
    const startX = e.clientX;
    const startW = el.getBoundingClientRect().width;
    const colW = column.getBoundingClientRect().width;
    const dir = a.align === "right" ? -1 : 1;
    const move = (ev: PointerEvent) => {
      const w = Math.round(((startW + (ev.clientX - startX) * dir * (a.align === "center" ? 2 : 1)) / colW) * 100);
      updateAttributes({ width: Math.min(100, Math.max(15, w)) });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  if (!a.src) {
    return (
      <NodeViewWrapper className="editor-placeholder-block" data-drag-handle>
        <div
          className="flex flex-col items-center gap-3 text-center"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            upload(e.dataTransfer.files?.[0] ?? null);
          }}
        >
          <I.Image className="h-6 w-6 text-muted" />
          {busy ? (
            <p className="flex items-center gap-2 text-sm text-muted">
              <Spinner /> Uploading…
            </p>
          ) : (
            <>
              <p className="text-sm text-muted">Drop an image here, or</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button type="button" className="editor-chip-btn" onClick={async () => upload(await pickFile(IMAGE_ACCEPT))}>
                  <I.Upload className="h-3.5 w-3.5" /> Upload
                </button>
                <span className="text-xs text-muted">or</span>
                <input value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), fromUrl())} placeholder="Paste image URL" className="h-8 w-56 rounded-md border border-line bg-bg px-2 text-sm focus:border-fg focus:outline-none" />
                <button type="button" className="editor-chip-btn" onClick={fromUrl}>
                  Embed
                </button>
              </div>
              <button type="button" onClick={deleteNode} className="text-xs text-muted hover:text-accent">
                Remove block
              </button>
            </>
          )}
        </div>
      </NodeViewWrapper>
    );
  }

  const style = a.align === "wide" || a.align === "full" ? undefined : { width: `${a.width || 100}%` };

  return (
    <NodeViewWrapper as="figure" ref={figure} className={cn("article-figure editor-figure", selected && "is-selected")} data-align={a.align} style={style}>
      <div className="relative" data-drag-handle>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={a.src} alt={a.alt} draggable={false} />
        {busy && (
          <div className="absolute inset-0 flex items-center justify-center bg-bg opacity-80">
            <Spinner />
          </div>
        )}
        {editable && selected && <span className="editor-resize-handle" onPointerDown={startResize} aria-hidden title="Drag to resize" />}
      </div>

      {editable && selected && (
        <div className="editor-node-toolbar" contentEditable={false}>
          {ALIGNS.map(({ v, label, Icon }) => (
            <button key={v} type="button" title={label} aria-label={label} aria-pressed={a.align === v} onClick={() => updateAttributes({ align: v })} className={cn("editor-node-btn", a.align === v && "is-active")}>
              <Icon className="h-4 w-4" />
            </button>
          ))}
          <span className="editor-node-sep" />
          {[33, 50, 75, 100].map((w) => (
            <button key={w} type="button" onClick={() => updateAttributes({ width: w })} className={cn("editor-node-btn text-xs font-semibold", a.width === w && "is-active")} aria-label={`Width ${w}%`}>
              {w}%
            </button>
          ))}
          <span className="editor-node-sep" />
          <button type="button" title="Replace image" aria-label="Replace image" className="editor-node-btn" onClick={async () => upload(await pickFile(IMAGE_ACCEPT))}>
            <I.Upload className="h-4 w-4" />
          </button>
          <button type="button" title="Delete image" aria-label="Delete image" className="editor-node-btn hover:text-accent" onClick={deleteNode}>
            <I.Trash className="h-4 w-4" />
          </button>
        </div>
      )}

      <figcaption contentEditable={false} className="!mt-2 space-y-1">
        <input
          value={a.caption ?? ""}
          onChange={(e) => updateAttributes({ caption: e.target.value })}
          placeholder={editable ? "Add a caption…" : ""}
          aria-label="Caption"
          disabled={!editable}
          className="w-full bg-transparent text-center text-inherit placeholder:text-muted focus:outline-none"
        />
        {editable && selected && (
          <input
            value={a.alt ?? ""}
            onChange={(e) => updateAttributes({ alt: e.target.value })}
            placeholder="Alt text (describe the image for screen readers)"
            aria-label="Alt text"
            className={cn("w-full rounded-md border bg-bg px-2 py-1 text-xs focus:border-fg focus:outline-none", a.alt ? "border-line" : "border-accent")}
          />
        )}
      </figcaption>
    </NodeViewWrapper>
  );
}
