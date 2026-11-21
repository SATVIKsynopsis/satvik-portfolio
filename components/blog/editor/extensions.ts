"use client";

import { Extension, InputRule, type AnyExtension, type Extensions } from "@tiptap/core";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { parseLineRanges } from "@/lib/blog/content";
import { schemaExtensions } from "@/lib/blog/schema";
import CodeBlockView from "./nodes/CodeBlockView";
import ImageView from "./nodes/ImageView";
import { AttachmentView, EmbedView, HtmlEmbedView, MathBlockView, MathInlineView, MermaidView } from "./nodes/AtomViews";
import { CalloutView, DetailsView } from "./nodes/WrapperViews";
import { SlashCommand } from "./SlashMenu";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const VIEWS: Record<string, any> = {
  codeBlock: CodeBlockView,
  image: ImageView,
  callout: CalloutView,
  details: DetailsView,
  mathBlock: MathBlockView,
  mathInline: MathInlineView,
  mermaid: MermaidView,
  embed: EmbedView,
  htmlEmbed: HtmlEmbedView,
  attachment: AttachmentView,
};

/** Shows highlighted and +/− lines inside code blocks while editing. */
const CodeLineDecorations = Extension.create({
  name: "codeLineDecorations",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("codeLineDecorations"),
        props: {
          decorations(state) {
            const decos: Decoration[] = [];
            state.doc.descendants((node, pos) => {
              if (node.type.name !== "codeBlock") return true;
              const hl = parseLineRanges(node.attrs.highlight);
              if (!hl.size && !node.attrs.diff) return false;
              let offset = pos + 1;
              node.textContent.split("\n").forEach((line, i) => {
                const cls: string[] = [];
                if (hl.has(i + 1)) cls.push("ed-hl");
                if (node.attrs.diff && line.startsWith("+")) cls.push("ed-add");
                if (node.attrs.diff && line.startsWith("-")) cls.push("ed-del");
                if (cls.length && line.length) decos.push(Decoration.inline(offset, offset + line.length, { class: cls.join(" ") }));
                offset += line.length + 1;
              });
              return false;
            });
            return DecorationSet.create(state.doc, decos);
          },
        },
      }),
    ];
  },
});

/** Typing $x^2$ turns into inline math. */
const MathShortcuts = Extension.create({
  name: "mathShortcuts",
  addInputRules() {
    const type = this.editor.schema.nodes.mathInline;
    return [
      new InputRule({
        find: /(?:^|[\s(])\$([^\s$](?:[^$\n]*[^\s$])?)\$$/,
        handler: ({ state, range, match }) => {
          const start = range.from + match[0].indexOf("$");
          state.tr.replaceWith(start, range.to, type.create({ latex: match[1] }));
        },
      }),
    ];
  },
});

export function editorExtensions(): Extensions {
  const base = schemaExtensions().map((ext: AnyExtension) => {
    const View = VIEWS[ext.name];
    if (!View) return ext;
    return (ext as AnyExtension & { extend: (c: object) => AnyExtension }).extend({
      addNodeView() {
        return ReactNodeViewRenderer(View);
      },
    });
  });

  return [
    ...base,
    Placeholder.configure({
      includeChildren: true,
      placeholder: ({ node }) => {
        if (node.type.name === "heading") return `Heading ${node.attrs.level}`;
        if (node.type.name === "paragraph") return "Write something, or press “/” for blocks…";
        return "";
      },
    }),
    CharacterCount,
    SlashCommand,
    CodeLineDecorations,
    MathShortcuts,
  ];
}
