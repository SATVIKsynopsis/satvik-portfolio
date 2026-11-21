// The document schema, free of React so the server can validate saved content against
// exactly the same rules the editor enforces. The editor adds node views on top of these.
import { Node, mergeAttributes, type Extensions, type Attribute } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { TextStyle, Color } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import TextAlign from "@tiptap/extension-text-align";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { TableKit } from "@tiptap/extension-table";
import { lowlight } from "./highlight";
import { safeUrl } from "./content";

/** Attribute stored as data-<name> so copy/paste between editors round-trips. */
const dataAttr = (name: string, def: unknown, kind: "string" | "number" | "boolean" = "string"): Attribute => ({
  default: def,
  parseHTML: (el) => {
    const v = el.getAttribute(`data-${name}`);
    if (v == null) return def;
    if (kind === "number") return Number(v) || def;
    if (kind === "boolean") return v === "true";
    return v;
  },
  renderHTML: (attrs) => (attrs[name] == null || attrs[name] === "" ? {} : { [`data-${name}`]: String(attrs[name]) }),
});

export const CALLOUT_VARIANTS = ["info", "tip", "success", "warning", "danger", "note"] as const;
export type CalloutVariant = (typeof CALLOUT_VARIANTS)[number];

export const CodeBlock = CodeBlockLowlight.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      filename: dataAttr("filename", ""),
      highlight: dataAttr("highlight", ""),
      lineNumbers: dataAttr("line-numbers", true, "boolean"),
      wrap: dataAttr("wrap", false, "boolean"),
      diff: dataAttr("diff", false, "boolean"),
    };
  },
}).configure({
  lowlight,
  defaultLanguage: "plaintext",
  enableTabIndentation: true,
  tabSize: 2,
});

export const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes() {
    return { variant: dataAttr("variant", "info") };
  },
  parseHTML() {
    return [{ tag: 'aside[data-type="callout"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["aside", mergeAttributes({ "data-type": "callout" }, HTMLAttributes), 0];
  },
});

export const Details = Node.create({
  name: "details",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes() {
    return { summary: dataAttr("summary", "Details"), open: dataAttr("open", false, "boolean") };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="details"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes({ "data-type": "details" }, HTMLAttributes), 0];
  },
});

export const IMAGE_ALIGNS = ["center", "left", "right", "wide", "full"] as const;

export const Figure = Node.create({
  name: "image",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      src: { default: "" },
      alt: { default: "" },
      caption: dataAttr("caption", ""),
      width: dataAttr("width", 100, "number"),
      align: dataAttr("align", "center"),
      naturalWidth: dataAttr("natural-width", null, "number"),
      naturalHeight: dataAttr("natural-height", null, "number"),
    };
  },
  parseHTML() {
    return [{ tag: "img[src]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["img", mergeAttributes(HTMLAttributes, { src: safeUrl(HTMLAttributes.src) ?? "" })];
  },
});

const atomBlock = (name: string, attrs: Record<string, Attribute>) =>
  Node.create({
    name,
    group: "block",
    atom: true,
    draggable: true,
    addAttributes: () => attrs,
    parseHTML: () => [{ tag: `div[data-type="${name}"]` }],
    renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes({ "data-type": name }, HTMLAttributes)],
  });

export const MathBlock = atomBlock("mathBlock", { latex: dataAttr("latex", "") });
export const Mermaid = atomBlock("mermaid", { code: dataAttr("code", "") });
export const Embed = atomBlock("embed", {
  url: dataAttr("url", ""),
  title: dataAttr("title", ""),
  description: dataAttr("description", ""),
  image: dataAttr("image", ""),
  siteName: dataAttr("site-name", ""),
  caption: dataAttr("caption", ""),
});
export const HtmlEmbed = atomBlock("htmlEmbed", {
  html: dataAttr("html", ""),
  height: dataAttr("height", 320, "number"),
  title: dataAttr("title", "Embedded content"),
});
export const Attachment = atomBlock("attachment", {
  url: dataAttr("url", ""),
  name: dataAttr("name", ""),
  size: dataAttr("size", 0, "number"),
  mimeType: dataAttr("mime", ""),
});

export const MathInline = Node.create({
  name: "mathInline",
  group: "inline",
  inline: true,
  atom: true,
  addAttributes() {
    return { latex: dataAttr("latex", "") };
  },
  parseHTML() {
    return [{ tag: 'span[data-type="mathInline"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes({ "data-type": "mathInline" }, HTMLAttributes)];
  },
});

/** Extensions that define the schema. Order matters only for parse priority. */
export function schemaExtensions(): Extensions {
  return [
    StarterKit.configure({
      codeBlock: false,
      heading: { levels: [1, 2, 3, 4, 5, 6] },
      link: {
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        defaultProtocol: "https",
        protocols: ["http", "https", "mailto"],
        isAllowedUri: (url) => safeUrl(url) !== null,
        HTMLAttributes: { rel: "noopener noreferrer nofollow", target: null },
      },
    }),
    CodeBlock,
    TextStyle,
    Color,
    Highlight.configure({ multicolor: true }),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Subscript,
    Superscript,
    TaskList,
    TaskItem.configure({ nested: true }),
    TableKit.configure({ table: { resizable: false } }),
    Callout,
    Details,
    Figure,
    MathBlock,
    MathInline,
    Mermaid,
    Embed,
    HtmlEmbed,
    Attachment,
  ];
}
