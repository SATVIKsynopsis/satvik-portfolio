"use client";

import type { Editor } from "@tiptap/core";
import { I } from "../icons";

export type BlockItem = {
  id: string;
  title: string;
  description: string;
  group: "Text" | "Lists" | "Blocks" | "Code & math" | "Media";
  keywords: string;
  icon: React.ReactNode;
  run: (editor: Editor) => void;
};

const ic = (C: (p: React.SVGProps<SVGSVGElement>) => JSX.Element) => <C className="h-4 w-4" />;

const heading = (level: 1 | 2 | 3 | 4 | 5 | 6): BlockItem => ({
  id: `h${level}`,
  title: `Heading ${level}`,
  description: level === 1 ? "Top-level section" : level === 2 ? "Section heading" : level === 3 ? "Subsection" : "Minor heading",
  group: "Text",
  keywords: `h${level} heading title section`,
  icon: <span className="text-[0.75rem] font-bold">H{level}</span>,
  run: (e) => e.chain().focus().setNode("heading", { level }).run(),
});

const callout = (variant: string, title: string, description: string): BlockItem => ({
  id: `callout-${variant}`,
  title,
  description,
  group: "Blocks",
  keywords: `callout admonition box ${variant} alert note`,
  icon: <span className="callout-dot" data-variant={variant} />,
  run: (e) => e.chain().focus().wrapIn("callout", { variant }).run(),
});

const atom = (type: string, attrs: Record<string, unknown> = {}) => (e: Editor) =>
  e.chain().focus().insertContent({ type, attrs }).run();

export const BLOCKS: BlockItem[] = [
  { id: "p", title: "Text", description: "Plain paragraph", group: "Text", keywords: "paragraph text body", icon: ic(I.Pilcrow), run: (e) => e.chain().focus().setParagraph().run() },
  heading(1),
  heading(2),
  heading(3),
  heading(4),
  heading(5),
  heading(6),
  { id: "quote", title: "Quote", description: "Blockquote", group: "Text", keywords: "quote blockquote citation", icon: ic(I.Quote), run: (e) => e.chain().focus().toggleBlockquote().run() },
  { id: "hr", title: "Divider", description: "Horizontal rule", group: "Text", keywords: "divider hr rule separator line", icon: ic(I.Minus), run: (e) => e.chain().focus().setHorizontalRule().run() },

  { id: "ul", title: "Bulleted list", description: "Unordered list", group: "Lists", keywords: "bullet list ul unordered", icon: ic(I.List), run: (e) => e.chain().focus().toggleBulletList().run() },
  { id: "ol", title: "Numbered list", description: "Ordered list", group: "Lists", keywords: "numbered ordered list ol", icon: ic(I.ListOrdered), run: (e) => e.chain().focus().toggleOrderedList().run() },
  { id: "todo", title: "Task list", description: "Checklist with checkboxes", group: "Lists", keywords: "todo task checkbox checklist", icon: ic(I.ListTodo), run: (e) => e.chain().focus().toggleTaskList().run() },

  {
    id: "code",
    title: "Code block",
    description: "Syntax-highlighted code",
    group: "Code & math",
    keywords: "code block snippet program rust cpp c javascript",
    icon: ic(I.CodeBlock),
    run: (e) => e.chain().focus().setCodeBlock({ language: "rust" }).run(),
  },
  {
    id: "diff",
    title: "Diff block",
    description: "Code with +/− lines",
    group: "Code & math",
    keywords: "diff patch change code",
    icon: ic(I.Diff),
    run: (e) => e.chain().focus().setNode("codeBlock", { language: "rust", diff: true }).run(),
  },
  { id: "math", title: "Equation", description: "Display math (LaTeX)", group: "Code & math", keywords: "math equation latex katex formula", icon: ic(I.Sigma), run: atom("mathBlock") },
  { id: "math-inline", title: "Inline equation", description: "Math inside a sentence", group: "Code & math", keywords: "inline math latex formula", icon: <span className="font-serif text-sm italic">x²</span>, run: atom("mathInline") },
  { id: "mermaid", title: "Diagram", description: "Mermaid flowchart, sequence…", group: "Code & math", keywords: "mermaid diagram flowchart graph sequence chart", icon: ic(I.Diagram), run: atom("mermaid") },

  callout("info", "Info callout", "Neutral information"),
  callout("tip", "Tip callout", "Helpful advice"),
  callout("success", "Success callout", "Positive outcome"),
  callout("warning", "Warning callout", "Proceed with care"),
  callout("danger", "Danger callout", "Critical caveat"),
  callout("note", "Note callout", "Aside or footnote"),
  {
    id: "details",
    title: "Collapsible section",
    description: "Toggle to show or hide content",
    group: "Blocks",
    keywords: "collapsible toggle details accordion spoiler",
    icon: ic(I.Details),
    run: (e) => e.chain().focus().wrapIn("details", { summary: "Click to expand" }).run(),
  },
  {
    id: "table",
    title: "Table",
    description: "3 × 3 with header row",
    group: "Blocks",
    keywords: "table grid rows columns",
    icon: ic(I.Table),
    run: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
  },

  { id: "image", title: "Image", description: "Upload or embed by URL", group: "Media", keywords: "image picture photo figure screenshot", icon: ic(I.Image), run: atom("image") },
  { id: "embed", title: "Embed", description: "YouTube, CodePen, link card…", group: "Media", keywords: "embed youtube video vimeo codepen codesandbox stackblitz link bookmark", icon: ic(I.Video), run: atom("embed") },
  { id: "html", title: "HTML embed", description: "Sandboxed custom HTML", group: "Media", keywords: "html custom embed iframe widget", icon: ic(I.Html), run: atom("htmlEmbed") },
  { id: "file", title: "File attachment", description: "Downloadable file", group: "Media", keywords: "file attachment download pdf zip upload", icon: ic(I.Paperclip), run: atom("attachment") },
];

export function filterBlocks(query: string) {
  const q = query.toLowerCase().trim();
  if (!q) return BLOCKS;
  return BLOCKS.filter((b) => `${b.title} ${b.keywords}`.toLowerCase().includes(q)).sort(
    (a, b) => Number(!a.title.toLowerCase().startsWith(q)) - Number(!b.title.toLowerCase().startsWith(q)),
  );
}
