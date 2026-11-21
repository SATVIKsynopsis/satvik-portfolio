"use client";

import type { Editor, JSONContent } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { safeUrl } from "@/lib/blog/content";
import { cn } from "@/lib/utils";
import { I } from "../icons";
import { Button, Dialog, Field, Input, toast } from "../ui";
import { editorExtensions } from "./extensions";
import Toolbar, { mod, TBtn } from "./Toolbar";
import { uploadFile } from "./upload";

type Props = {
  initialContent: JSONContent;
  onUpdate: (editor: Editor) => void;
  onReady?: (editor: Editor) => void;
  className?: string;
};

/** Uploads dropped/pasted images and inserts them at `pos`. */
async function insertImages(editor: Editor, files: File[], pos: number) {
  const images = files.filter((f) => f.type.startsWith("image/"));
  if (!images.length) return false;
  toast(images.length > 1 ? `Uploading ${images.length} images…` : "Uploading image…");
  for (const file of images) {
    try {
      const r = await uploadFile(file, "image");
      editor
        .chain()
        .insertContentAt(Math.min(pos, editor.state.doc.content.size), {
          type: "image",
          attrs: { src: r.url, alt: file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "), naturalWidth: r.width ?? null, naturalHeight: r.height ?? null },
        })
        .run();
    } catch (e) {
      toast((e as Error).message, "error");
    }
  }
  return true;
}

function LinkDialog({ editor, open, onClose }: { editor: Editor; open: boolean; onClose: () => void }) {
  const [href, setHref] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const hasSelection = useRef(false);

  useEffect(() => {
    if (!open) return;
    const { from, to } = editor.state.selection;
    hasSelection.current = from !== to || editor.isActive("link");
    setHref(editor.getAttributes("link").href ?? "");
    setText("");
    setError("");
  }, [open, editor]);

  const apply = () => {
    if (!href.trim()) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return onClose();
    }
    const withProto = /^[a-z][a-z0-9+.-]*:|^\/|^#/i.test(href.trim()) ? href.trim() : `https://${href.trim()}`;
    const url = safeUrl(withProto);
    if (!url) return setError("Use an http(s), mailto:, relative (/path) or #anchor link");
    if (hasSelection.current) editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    else editor.chain().focus().insertContent({ type: "text", text: text.trim() || url, marks: [{ type: "link", attrs: { href: url } }] }).run();
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={editor.isActive("link") ? "Edit link" : "Add link"}
      footer={
        <>
          {editor.isActive("link") && (
            <Button
              variant="ghost"
              onClick={() => {
                editor.chain().focus().extendMarkRange("link").unsetLink().run();
                onClose();
              }}
            >
              <I.Unlink className="h-4 w-4" /> Remove link
            </Button>
          )}
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={apply}>
            Apply
          </Button>
        </>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          apply();
        }}
      >
        <Field label="URL" htmlFor="link-url" error={error} hint="External links open in a new tab on the published page.">
          <Input id="link-url" autoFocus value={href} onChange={(e) => setHref(e.target.value)} placeholder="https://doc.rust-lang.org/…" />
        </Field>
        {!hasSelection.current && (
          <Field label="Link text" htmlFor="link-text">
            <Input id="link-text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Shown instead of the URL" />
          </Field>
        )}
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}

const SHORTCUTS: [string, string][] = [
  ["Bold / Italic / Underline", `${mod} B / I / U`],
  ["Strikethrough", `${mod} ⇧ S`],
  ["Inline code", `${mod} E`],
  ["Highlight", `${mod} ⇧ H`],
  ["Subscript / Superscript", `${mod} , / .`],
  ["Link", `${mod} K`],
  ["Heading 1–6", `${mod} ⌥ 1–6`],
  ["Paragraph", `${mod} ⌥ 0`],
  ["Bulleted / numbered / task list", `${mod} ⇧ 8 / 7 / 9`],
  ["Indent / outdent list item", "Tab / ⇧ Tab"],
  ["Blockquote", `${mod} ⇧ B`],
  ["Code block", `${mod} ⌥ C  or  \`\`\`lang`],
  ["Align left / center / right / justify", `${mod} ⇧ L / E / R / J`],
  ["Inline math", "$x^2$"],
  ["Block menu", "/"],
  ["Undo / Redo", `${mod} Z / ${mod} ⇧ Z`],
  ["Save", `${mod} S`],
  ["Full-screen writing", `${mod} ⇧ F`],
  ["Markdown shortcuts", "# ## > - 1. [ ] --- ``` "],
];

function SelectionBubble({ editor, onLink }: { editor: Editor; onLink: () => void }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      code: e.isActive("code"),
      link: e.isActive("link"),
      hl: e.isActive("highlight"),
    }),
  });
  return (
    <BubbleMenu
      editor={editor}
      shouldShow={({ editor: e, state, from, to }) =>
        e.isEditable && from !== to && !(state.selection instanceof NodeSelection) && !e.isActive("codeBlock") && !e.isActive("image")
      }
      className="bubble-menu"
    >
      <TBtn label="Bold" active={s.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
        <I.Bold className="h-4 w-4" />
      </TBtn>
      <TBtn label="Italic" active={s.italic} onClick={() => editor.chain().focus().toggleItalic().run()}>
        <I.Italic className="h-4 w-4" />
      </TBtn>
      <TBtn label="Underline" active={s.underline} onClick={() => editor.chain().focus().toggleUnderline().run()}>
        <I.Underline className="h-4 w-4" />
      </TBtn>
      <TBtn label="Strikethrough" active={s.strike} onClick={() => editor.chain().focus().toggleStrike().run()}>
        <I.Strike className="h-4 w-4" />
      </TBtn>
      <TBtn label="Inline code" active={s.code} onClick={() => editor.chain().focus().toggleCode().run()}>
        <I.Code className="h-4 w-4" />
      </TBtn>
      <TBtn label="Highlight" active={s.hl} onClick={() => editor.chain().focus().toggleHighlight({ color: "var(--hl-yellow)" }).run()}>
        <I.Highlighter className="h-4 w-4" />
      </TBtn>
      <TBtn label="Link" active={s.link} onClick={onLink}>
        <I.Link className="h-4 w-4" />
      </TBtn>
    </BubbleMenu>
  );
}

export default function RichEditor({ initialContent, onUpdate, onReady, className }: Props) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const extensions = useMemo(() => editorExtensions(), []);
  const editorRef = useRef<Editor | null>(null);
  const cb = useRef({ onUpdate });
  cb.current = { onUpdate };

  const handleFiles = useCallback((view: EditorView, files: FileList | null | undefined, pos: number) => {
    const list = Array.from(files ?? []);
    if (!editorRef.current || !list.some((f) => f.type.startsWith("image/"))) return false;
    insertImages(editorRef.current, list, pos);
    return true;
  }, []);

  const editor = useEditor({
    extensions,
    content: initialContent,
    immediatelyRender: false,
    editorProps: {
      attributes: { class: "prose-article editor-content", "aria-label": "Article body", spellcheck: "true" },
      handlePaste: (view, event) => (event.clipboardData?.files?.length ? handleFiles(view, event.clipboardData.files, view.state.selection.from) : false),
      handleDrop: (view, event, _slice, moved) => {
        if (moved || !event.dataTransfer?.files?.length) return false;
        const pos = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos ?? view.state.selection.from;
        return handleFiles(view, event.dataTransfer.files, pos);
      },
      handleKeyDown: (_view, event) => {
        const m = event.metaKey || event.ctrlKey;
        if (m && event.key.toLowerCase() === "k") {
          event.preventDefault();
          setLinkOpen(true);
          return true;
        }
        if (m && event.key === "/") {
          event.preventDefault();
          setHelpOpen(true);
          return true;
        }
        return false;
      },
    },
    onCreate: ({ editor: e }) => {
      editorRef.current = e;
      onReady?.(e);
    },
    onUpdate: ({ editor: e }) => cb.current.onUpdate(e),
  });

  if (!editor) {
    return (
      <div className={cn("editor-shell", className)} aria-busy="true">
        <div className="editor-toolbar h-11" />
        <div className="prose-article editor-content animate-pulse">
          <div className="h-5 w-3/4 rounded bg-subtle" />
          <div className="mt-4 h-5 w-2/3 rounded bg-subtle" />
        </div>
      </div>
    );
  }

  return (
    <div className={cn("editor-shell", className)}>
      <Toolbar editor={editor} onLink={() => setLinkOpen(true)} onShortcuts={() => setHelpOpen(true)} />
      <SelectionBubble editor={editor} onLink={() => setLinkOpen(true)} />
      <EditorContent editor={editor} />
      <LinkDialog editor={editor} open={linkOpen} onClose={() => setLinkOpen(false)} />
      <Dialog open={helpOpen} onClose={() => setHelpOpen(false)} title="Keyboard shortcuts" width="max-w-xl">
        <dl className="divide-y divide-line text-sm">
          {SHORTCUTS.map(([what, keys]) => (
            <div key={what} className="flex items-center justify-between gap-4 py-2">
              <dt className="text-fg">{what}</dt>
              <dd>
                <kbd className="rounded border border-line bg-subtle px-1.5 py-0.5 font-mono text-xs text-muted">{keys}</kbd>
              </dd>
            </div>
          ))}
        </dl>
      </Dialog>
    </div>
  );
}
