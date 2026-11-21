"use client";

import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import { useCallback, useRef, useState } from "react";
import { HIGHLIGHT_COLORS, TEXT_COLORS } from "@/lib/blog/content";
import { cn } from "@/lib/utils";
import { I } from "../icons";
import { useDismiss } from "../ui";
import { BLOCKS } from "./blocks";

export const mod = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";

type BtnProps = {
  label: string;
  shortcut?: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
};

export function TBtn({ label, shortcut, active, disabled, onClick, children, className }: BtnProps) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()} // keep the editor selection
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      data-tip={shortcut ? `${label}  ${shortcut}` : label}
      className={cn("tb-btn tip", active && "is-active", className)}
    >
      {children}
    </button>
  );
}

const Sep = () => <span className="tb-sep" aria-hidden />;

function Popover({ button, children, label }: { button: (open: boolean, toggle: () => void) => React.ReactNode; children: (close: () => void) => React.ReactNode; label: string }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, wrap);
  return (
    <div ref={wrap} className="relative">
      {button(open, () => setOpen((o) => !o))}
      {open && (
        <div className="tb-pop" role="dialog" aria-label={label}>
          {children(close)}
        </div>
      )}
    </div>
  );
}

function ColorPicker({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({ color: e.getAttributes("textStyle").color as string | undefined, hl: e.getAttributes("highlight").color as string | undefined }),
  });
  return (
    <Popover
      label="Text color and highlight"
      button={(open, toggle) => (
        <TBtn label="Text color & highlight" active={open} onClick={toggle}>
          <span className="relative flex flex-col items-center">
            <I.Palette className="h-4 w-4" />
            <span className="absolute -bottom-1 h-[3px] w-4 rounded" style={{ background: state.color || state.hl || "currentColor" }} />
          </span>
        </TBtn>
      )}
    >
      {(close) => (
        <div className="w-56 space-y-3 p-3">
          <div>
            <p className="mb-2 text-xs font-semibold text-muted">Text color</p>
            <div className="grid grid-cols-9 gap-1">
              {TEXT_COLORS.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  title={c.name}
                  aria-label={`Text ${c.name}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    if (c.value) editor.chain().focus().setColor(c.value).run();
                    else editor.chain().focus().unsetColor().run();
                    close();
                  }}
                  className={cn("flex h-5 w-5 items-center justify-center rounded border text-[0.7rem] font-bold", (state.color ?? "") === c.value ? "border-fg" : "border-line")}
                  style={{ color: c.value || "var(--color-text)" }}
                >
                  A
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold text-muted">Highlight</p>
            <div className="grid grid-cols-8 gap-1">
              <button
                type="button"
                title="None"
                aria-label="Remove highlight"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  editor.chain().focus().unsetHighlight().run();
                  close();
                }}
                className="flex h-5 w-5 items-center justify-center rounded border border-line text-muted"
              >
                <I.X className="h-3 w-3" />
              </button>
              {HIGHLIGHT_COLORS.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  title={c.name}
                  aria-label={`Highlight ${c.name}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    editor.chain().focus().setHighlight({ color: c.value }).run();
                    close();
                  }}
                  className={cn("h-5 w-5 rounded border", state.hl === c.value ? "border-fg" : "border-line")}
                  style={{ background: c.value }}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </Popover>
  );
}

function InsertMenu({ editor }: { editor: Editor }) {
  const groups = Array.from(new Set(BLOCKS.map((b) => b.group)));
  return (
    <Popover
      label="Insert block"
      button={(open, toggle) => (
        <TBtn label="Insert block" shortcut="/" active={open} onClick={toggle} className="w-auto gap-1 px-2">
          <I.Plus className="h-4 w-4" />
          <span className="hidden text-[0.8125rem] font-medium md:inline">Insert</span>
        </TBtn>
      )}
    >
      {(close) => (
        <div className="max-h-[60vh] w-72 overflow-y-auto p-1.5">
          {groups.map((g) => (
            <div key={g}>
              <div className="slash-group">{g}</div>
              {BLOCKS.filter((b) => b.group === g && !/^h[1-6]$|^p$/.test(b.id)).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    b.run(editor);
                    close();
                  }}
                  className="slash-item"
                >
                  <span className="slash-icon">{b.icon}</span>
                  <span className="min-w-0 text-left">
                    <span className="block truncate text-sm font-medium text-fg">{b.title}</span>
                    <span className="block truncate text-xs text-muted">{b.description}</span>
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </Popover>
  );
}

export default function Toolbar({ editor, onLink, onShortcuts }: { editor: Editor; onLink: () => void; onShortcuts: () => void }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      block: e.isActive("heading") ? `h${e.getAttributes("heading").level}` : e.isActive("codeBlock") ? "code" : "p",
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      code: e.isActive("code"),
      sub: e.isActive("subscript"),
      sup: e.isActive("superscript"),
      link: e.isActive("link"),
      ul: e.isActive("bulletList"),
      ol: e.isActive("orderedList"),
      task: e.isActive("taskList"),
      quote: e.isActive("blockquote"),
      codeBlock: e.isActive("codeBlock"),
      callout: e.isActive("callout"),
      align: (["left", "center", "right", "justify"] as const).find((a) => e.isActive({ textAlign: a })) ?? "left",
      table: e.isActive("table"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
      canSink: e.can().sinkListItem("listItem") || e.can().sinkListItem("taskItem"),
      canLift: e.can().liftListItem("listItem") || e.can().liftListItem("taskItem"),
    }),
  });

  const c = () => editor.chain().focus();
  const setBlock = (v: string) => {
    if (v === "p") c().setParagraph().run();
    else if (v === "code") c().toggleCodeBlock().run();
    else c().setHeading({ level: Number(v.slice(1)) as 1 }).run();
  };
  const alignIcons = { left: I.AlignLeft, center: I.AlignCenter, right: I.AlignRight, justify: I.AlignJustify };
  const AlignIcon = alignIcons[s.align];
  const nextAlign = { left: "center", center: "right", right: "justify", justify: "left" } as const;

  return (
    <div className="editor-toolbar" role="toolbar" aria-label="Formatting">
      <div className="flex flex-wrap items-center gap-0.5">
        <TBtn label="Undo" shortcut={`${mod}Z`} disabled={!s.canUndo} onClick={() => c().undo().run()}>
          <I.Undo className="h-4 w-4" />
        </TBtn>
        <TBtn label="Redo" shortcut={`${mod}⇧Z`} disabled={!s.canRedo} onClick={() => c().redo().run()}>
          <I.Redo className="h-4 w-4" />
        </TBtn>
        <Sep />
        <select value={s.block} onChange={(e) => setBlock(e.target.value)} aria-label="Block type" className="tb-select">
          <option value="p">Paragraph</option>
          {[1, 2, 3, 4, 5, 6].map((l) => (
            <option key={l} value={`h${l}`}>
              Heading {l}
            </option>
          ))}
          <option value="code">Code block</option>
        </select>
        <Sep />
        <TBtn label="Bold" shortcut={`${mod}B`} active={s.bold} onClick={() => c().toggleBold().run()}>
          <I.Bold className="h-4 w-4" />
        </TBtn>
        <TBtn label="Italic" shortcut={`${mod}I`} active={s.italic} onClick={() => c().toggleItalic().run()}>
          <I.Italic className="h-4 w-4" />
        </TBtn>
        <TBtn label="Underline" shortcut={`${mod}U`} active={s.underline} onClick={() => c().toggleUnderline().run()}>
          <I.Underline className="h-4 w-4" />
        </TBtn>
        <TBtn label="Strikethrough" shortcut={`${mod}⇧S`} active={s.strike} onClick={() => c().toggleStrike().run()}>
          <I.Strike className="h-4 w-4" />
        </TBtn>
        <TBtn label="Inline code" shortcut={`${mod}E`} active={s.code} onClick={() => c().toggleCode().run()}>
          <I.Code className="h-4 w-4" />
        </TBtn>
        <TBtn label="Subscript" shortcut={`${mod},`} active={s.sub} onClick={() => c().toggleSubscript().run()} className="hidden sm:inline-flex">
          <I.Subscript className="h-4 w-4" />
        </TBtn>
        <TBtn label="Superscript" shortcut={`${mod}.`} active={s.sup} onClick={() => c().toggleSuperscript().run()} className="hidden sm:inline-flex">
          <I.Superscript className="h-4 w-4" />
        </TBtn>
        <ColorPicker editor={editor} />
        <TBtn label="Link" shortcut={`${mod}K`} active={s.link} onClick={onLink}>
          <I.Link className="h-4 w-4" />
        </TBtn>
        <Sep />
        <TBtn label={`Align ${s.align} (click to cycle)`} shortcut={`${mod}⇧L/E/R/J`} active={s.align !== "left"} onClick={() => c().setTextAlign(nextAlign[s.align]).run()}>
          <AlignIcon className="h-4 w-4" />
        </TBtn>
        <TBtn label="Bulleted list" shortcut={`${mod}⇧8`} active={s.ul} onClick={() => c().toggleBulletList().run()}>
          <I.List className="h-4 w-4" />
        </TBtn>
        <TBtn label="Numbered list" shortcut={`${mod}⇧7`} active={s.ol} onClick={() => c().toggleOrderedList().run()}>
          <I.ListOrdered className="h-4 w-4" />
        </TBtn>
        <TBtn label="Task list" shortcut={`${mod}⇧9`} active={s.task} onClick={() => c().toggleTaskList().run()}>
          <I.ListTodo className="h-4 w-4" />
        </TBtn>
        <TBtn label="Indent" shortcut="Tab" disabled={!s.canSink} onClick={() => c().sinkListItem(editor.isActive("taskItem") ? "taskItem" : "listItem").run()} className="hidden md:inline-flex">
          <I.Indent className="h-4 w-4" />
        </TBtn>
        <TBtn label="Outdent" shortcut="⇧Tab" disabled={!s.canLift} onClick={() => c().liftListItem(editor.isActive("taskItem") ? "taskItem" : "listItem").run()} className="hidden md:inline-flex">
          <I.Outdent className="h-4 w-4" />
        </TBtn>
        <TBtn label="Quote" shortcut={`${mod}⇧B`} active={s.quote} onClick={() => c().toggleBlockquote().run()}>
          <I.Quote className="h-4 w-4" />
        </TBtn>
        <TBtn label="Divider" onClick={() => c().setHorizontalRule().run()} className="hidden sm:inline-flex">
          <I.Minus className="h-4 w-4" />
        </TBtn>
        <Sep />
        <TBtn label="Image" onClick={() => c().insertContent({ type: "image" }).run()}>
          <I.Image className="h-4 w-4" />
        </TBtn>
        <TBtn label="Table" active={s.table} onClick={() => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>
          <I.Table className="h-4 w-4" />
        </TBtn>
        <TBtn label="Code block" shortcut={`${mod}⌥C`} active={s.codeBlock} onClick={() => c().toggleCodeBlock().run()}>
          <I.CodeBlock className="h-4 w-4" />
        </TBtn>
        <TBtn label="Callout" active={s.callout} onClick={() => (s.callout ? c().lift("callout").run() : c().wrapIn("callout", { variant: "info" }).run())}>
          <I.Callout className="h-4 w-4" />
        </TBtn>
        <TBtn label="Equation" onClick={() => c().insertContent({ type: "mathBlock" }).run()}>
          <I.Sigma className="h-4 w-4" />
        </TBtn>
        <TBtn label="Diagram" onClick={() => c().insertContent({ type: "mermaid" }).run()} className="hidden sm:inline-flex">
          <I.Diagram className="h-4 w-4" />
        </TBtn>
        <TBtn label="Embed" onClick={() => c().insertContent({ type: "embed" }).run()} className="hidden sm:inline-flex">
          <I.Video className="h-4 w-4" />
        </TBtn>
        <InsertMenu editor={editor} />
        <span className="ml-auto" />
        <TBtn label="Keyboard shortcuts" shortcut={`${mod}/`} onClick={onShortcuts} className="hidden md:inline-flex">
          <I.Keyboard className="h-4 w-4" />
        </TBtn>
      </div>

      {s.table && (
        <div className="tb-context" role="toolbar" aria-label="Table">
          <span className="text-xs font-semibold text-muted">Table</span>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => c().addRowBefore().run()}>Row above</button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => c().addRowAfter().run()}>Row below</button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => c().deleteRow().run()}>Delete row</button>
          <span className="tb-sep" />
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => c().addColumnBefore().run()}>Column left</button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => c().addColumnAfter().run()}>Column right</button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => c().deleteColumn().run()}>Delete column</button>
          <span className="tb-sep" />
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => c().toggleHeaderRow().run()}>Header row</button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => c().toggleHeaderColumn().run()}>Header column</button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => c().mergeOrSplit().run()}>Merge / split</button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => c().deleteTable().run()} className="!text-accent">Delete table</button>
        </div>
      )}
    </div>
  );
}
