"use client";

import { Extension, type Editor, type Range } from "@tiptap/core";
import { ReactRenderer } from "@tiptap/react";
import Suggestion, { type SuggestionKeyDownProps, type SuggestionProps } from "@tiptap/suggestion";
import { PluginKey } from "@tiptap/pm/state";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { blogFontVars } from "../fonts";
import { filterBlocks, type BlockItem } from "./blocks";

type ListProps = { items: BlockItem[]; command: (item: BlockItem) => void; query: string };
export type SlashListHandle = { onKeyDown: (e: KeyboardEvent) => boolean };

const BlockList = forwardRef<SlashListHandle, ListProps>(function BlockList({ items, command, query }, ref) {
  const [index, setIndex] = useState(0);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => setIndex(0), [query]);
  useEffect(() => {
    list.current?.querySelector(`[data-index="${index}"]`)?.scrollIntoView({ block: "nearest" });
  }, [index]);

  useImperativeHandle(ref, () => ({
    onKeyDown: (e) => {
      if (!items.length) return false;
      if (e.key === "ArrowDown") {
        setIndex((i) => (i + 1) % items.length);
        return true;
      }
      if (e.key === "ArrowUp") {
        setIndex((i) => (i - 1 + items.length) % items.length);
        return true;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        command(items[index]);
        return true;
      }
      return false;
    },
  }));

  if (!items.length) {
    return <div className="slash-menu px-3 py-2.5 text-sm text-muted">No blocks match “{query}”</div>;
  }

  let lastGroup = "";
  return (
    <div ref={list} className="slash-menu" role="listbox" aria-label="Insert block">
      {items.map((item, i) => {
        const header = item.group !== lastGroup ? item.group : null;
        lastGroup = item.group;
        return (
          <div key={item.id}>
            {header && <div className="slash-group">{header}</div>}
            <button
              type="button"
              role="option"
              aria-selected={i === index}
              data-index={i}
              onMouseEnter={() => setIndex(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => command(item)}
              className={cn("slash-item", i === index && "is-active")}
            >
              <span className="slash-icon">{item.icon}</span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-fg">{item.title}</span>
                <span className="block truncate text-xs text-muted">{item.description}</span>
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
});

function place(el: HTMLElement, rect: DOMRect | null | undefined) {
  if (!rect) return;
  const h = Math.min(el.offsetHeight || 320, 340);
  const below = window.innerHeight - rect.bottom > h + 12;
  el.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - 300))}px`;
  el.style.top = below ? `${rect.bottom + 6}px` : `${Math.max(8, rect.top - h - 6)}px`;
}

export const SlashCommand = Extension.create({
  name: "slashCommand",
  addProseMirrorPlugins() {
    return [
      Suggestion<BlockItem, BlockItem>({
        editor: this.editor,
        pluginKey: new PluginKey("slashCommand"),
        char: "/",
        startOfLine: false,
        allowSpaces: false,
        allow: ({ state, range }) => {
          const $from = state.doc.resolve(range.from);
          return !$from.parent.type.spec.code && $from.parent.type.name !== "codeBlock";
        },
        items: ({ query }) => filterBlocks(query),
        command: ({ editor, range, props }: { editor: Editor; range: Range; props: BlockItem }) => {
          editor.chain().focus().deleteRange(range).run();
          props.run(editor);
        },
        render: () => {
          let renderer: ReactRenderer<SlashListHandle, ListProps> | null = null;
          let wrap: HTMLDivElement | null = null;
          return {
            onStart: (props: SuggestionProps<BlockItem, BlockItem>) => {
              renderer = new ReactRenderer(BlockList, { props: { items: props.items, command: props.command, query: props.query }, editor: props.editor });
              wrap = document.createElement("div");
              wrap.className = `${blogFontVars} blog-root slash-wrap`;
              wrap.appendChild(renderer.element);
              document.body.appendChild(wrap);
              requestAnimationFrame(() => wrap && place(wrap, props.clientRect?.()));
            },
            onUpdate: (props: SuggestionProps<BlockItem, BlockItem>) => {
              renderer?.updateProps({ items: props.items, command: props.command, query: props.query });
              if (wrap) place(wrap, props.clientRect?.());
            },
            onKeyDown: (props: SuggestionKeyDownProps) => {
              if (props.event.key === "Escape") {
                wrap?.remove();
                return true;
              }
              return renderer?.ref?.onKeyDown(props.event) ?? false;
            },
            onExit: () => {
              wrap?.remove();
              renderer?.destroy();
              renderer = null;
              wrap = null;
            },
          };
        },
      }),
    ];
  },
});
