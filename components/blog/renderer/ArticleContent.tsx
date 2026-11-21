// Renders the editor's JSON document as React. Works on the server (published pages) and the
// client (live preview). Security model: only node and mark types listed here are rendered,
// every URL passes an allow-list, styles come from fixed values, and the only raw HTML is
// KaTeX output (escaped by KaTeX with trust: false).
import Image from "next/image";
import katex from "katex";
import type { CSSProperties, ReactNode } from "react";
import { getHeadings, nodeText, safeColor, safeUrl } from "@/lib/blog/content";
import { resolveEmbed } from "@/lib/blog/embeds";
import type { JSONContent } from "@/lib/blog/types";
import CodeBlock from "./CodeBlock";
import HtmlEmbed from "./HtmlEmbed";
import Mermaid from "./Mermaid";

type Ctx = { ids: string[]; next: number };

const ALIGN = new Set(["left", "center", "right", "justify"]);
const CALLOUTS: Record<string, string> = { info: "Info", tip: "Tip", success: "Success", warning: "Warning", danger: "Danger", note: "Note" };

const alignStyle = (node: JSONContent): CSSProperties | undefined => {
  const a = node.attrs?.textAlign;
  return typeof a === "string" && ALIGN.has(a) && a !== "left" ? { textAlign: a as CSSProperties["textAlign"] } : undefined;
};

export function renderMath(latex: string, displayMode: boolean) {
  return katex.renderToString(latex.slice(0, 10_000), {
    displayMode,
    throwOnError: false,
    trust: false,
    strict: "ignore",
    output: "htmlAndMathml",
    maxExpand: 500,
  });
}

/** Hosts next/image may optimise (must match images.remotePatterns in next.config.js). */
export const isOptimizableImage = (src: string) => src.startsWith("/") || /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i.test(src);

export const formatBytes = (n: number) =>
  n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : n >= 1024 ? `${Math.round(n / 1024)} KB` : `${n} B`;

function renderText(node: JSONContent, key: string): ReactNode {
  let el: ReactNode = node.text ?? "";
  for (const mark of node.marks ?? []) {
    const a = mark.attrs ?? {};
    switch (mark.type) {
      case "bold":
        el = <strong key={key}>{el}</strong>;
        break;
      case "italic":
        el = <em key={key}>{el}</em>;
        break;
      case "underline":
        el = <u key={key}>{el}</u>;
        break;
      case "strike":
        el = <s key={key}>{el}</s>;
        break;
      case "code":
        el = <code key={key}>{el}</code>;
        break;
      case "subscript":
        el = <sub key={key}>{el}</sub>;
        break;
      case "superscript":
        el = <sup key={key}>{el}</sup>;
        break;
      case "highlight": {
        const c = safeColor(a.color);
        el = (
          <mark key={key} style={c ? { backgroundColor: c } : undefined}>
            {el}
          </mark>
        );
        break;
      }
      case "textStyle": {
        const c = safeColor(a.color);
        if (c) el = <span key={key} style={{ color: c }}>{el}</span>;
        break;
      }
      case "link": {
        const href = safeUrl(a.href);
        if (!href) break;
        const external = /^https?:/.test(href);
        el = (
          <a key={key} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {el}
          </a>
        );
        break;
      }
    }
  }
  return el;
}

function Figure({ node }: { node: JSONContent }) {
  const a = node.attrs ?? {};
  const src = safeUrl(a.src, { mailto: false });
  if (!src) return null;
  const alt = String(a.alt ?? "");
  const caption = String(a.caption ?? "");
  const align = ["left", "right", "wide", "full"].includes(a.align) ? a.align : "center";
  const width = Math.min(100, Math.max(10, Number(a.width) || 100));
  const nw = Number(a.naturalWidth) || 0;
  const nh = Number(a.naturalHeight) || 0;
  const style = align === "wide" || align === "full" ? undefined : { width: `${width}%` };

  return (
    <figure className="article-figure" data-align={align} style={style}>
      {nw && nh && isOptimizableImage(src) ? (
        <Image src={src} alt={alt} width={nw} height={nh} sizes="(max-width: 768px) 100vw, 720px" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading="lazy" decoding="async" width={nw || undefined} height={nh || undefined} />
      )}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

function EmbedBlock({ node }: { node: JSONContent }) {
  const a = node.attrs ?? {};
  const url = safeUrl(a.url, { relative: false, mailto: false });
  if (!url) return null;
  const caption = String(a.caption ?? "");
  const embed = resolveEmbed(url);
  if (embed) {
    return (
      <figure className="article-embed">
        <div className="embed-frame" style={{ aspectRatio: String(embed.aspect) }}>
          <iframe
            src={embed.src}
            title={String(a.title || `${embed.label} embed`)}
            loading="lazy"
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-same-origin allow-popups allow-presentation allow-forms"
          />
        </div>
        {caption && <figcaption>{caption}</figcaption>}
      </figure>
    );
  }
  const image = safeUrl(a.image, { relative: false, mailto: false });
  const host = new URL(url).hostname.replace(/^www\./, "");
  return (
    <figure className="article-embed">
      <a className="bookmark" href={url} target="_blank" rel="noopener noreferrer">
        <span className="bookmark-body">
          <span className="bookmark-title">{String(a.title || url)}</span>
          {a.description && <span className="bookmark-desc">{String(a.description)}</span>}
          <span className="bookmark-site">{String(a.siteName || host)}</span>
        </span>
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="bookmark-image" src={image} alt="" loading="lazy" />
        )}
      </a>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

function renderChildren(node: JSONContent, ctx: Ctx, key: string) {
  return (node.content ?? []).map((c, i) => renderNode(c, ctx, `${key}.${i}`, false));
}

function renderNode(node: JSONContent, ctx: Ctx, key: string, topLevel: boolean): ReactNode {
  const a = node.attrs ?? {};
  const kids = () => renderChildren(node, ctx, key);

  switch (node.type) {
    case "text":
      return renderText(node, key);
    case "hardBreak":
      return <br key={key} />;
    case "paragraph":
      if (!node.content?.length) return <p key={key} className="empty-p" aria-hidden />;
      return (
        <p key={key} style={alignStyle(node)}>
          {kids()}
        </p>
      );
    case "heading": {
      // The article title is the page's only <h1>, so content headings shift down one level.
      const level = Math.min(6, Math.max(1, Number(a.level) || 2));
      const Tag = `h${Math.min(6, level + 1)}` as "h2";
      const id = topLevel && nodeText(node).trim() ? ctx.ids[ctx.next++] : undefined;
      return (
        <Tag key={key} id={id} className={`h-${level}`} style={alignStyle(node)}>
          {kids()}
          {id && (
            <a href={`#${id}`} className="heading-anchor" aria-label="Link to this section">
              #
            </a>
          )}
        </Tag>
      );
    }
    case "blockquote":
      return <blockquote key={key}>{kids()}</blockquote>;
    case "bulletList":
      return <ul key={key}>{kids()}</ul>;
    case "orderedList": {
      const start = Number(a.start) || 1;
      return (
        <ol key={key} start={start !== 1 ? start : undefined}>
          {kids()}
        </ol>
      );
    }
    case "listItem":
      return <li key={key}>{kids()}</li>;
    case "taskList":
      return (
        <ul key={key} className="task-list">
          {kids()}
        </ul>
      );
    case "taskItem":
      return (
        <li key={key} className="task-item" data-checked={a.checked ? "" : undefined}>
          <input type="checkbox" checked={!!a.checked} disabled readOnly aria-label={a.checked ? "Done" : "Not done"} />
          <div>{kids()}</div>
        </li>
      );
    case "horizontalRule":
      return <hr key={key} />;
    case "codeBlock":
      return (
        <CodeBlock
          key={key}
          code={nodeText(node)}
          language={a.language}
          filename={a.filename}
          highlight={a.highlight}
          lineNumbers={a.lineNumbers !== false}
          wrap={!!a.wrap}
          diff={!!a.diff}
        />
      );
    case "image":
      return <Figure key={key} node={node} />;
    case "table":
      return (
        <div key={key} className="table-wrap" tabIndex={0} role="region" aria-label="Table">
          <table>
            <tbody>{kids()}</tbody>
          </table>
        </div>
      );
    case "tableRow":
      return <tr key={key}>{kids()}</tr>;
    case "tableHeader":
    case "tableCell": {
      const Tag = node.type === "tableHeader" ? "th" : "td";
      const colSpan = Number(a.colspan) > 1 ? Number(a.colspan) : undefined;
      const rowSpan = Number(a.rowspan) > 1 ? Number(a.rowspan) : undefined;
      return (
        <Tag key={key} colSpan={colSpan} rowSpan={rowSpan} scope={Tag === "th" ? "col" : undefined}>
          {kids()}
        </Tag>
      );
    }
    case "callout": {
      const variant = CALLOUTS[a.variant] ? a.variant : "info";
      return (
        <aside key={key} className="callout" data-variant={variant} role="note" aria-label={CALLOUTS[variant]}>
          <span className="callout-icon" aria-hidden />
          <div className="callout-body">{kids()}</div>
        </aside>
      );
    }
    case "details":
      return (
        <details key={key} className="details-block" open={!!a.open}>
          <summary>{String(a.summary || "Details")}</summary>
          <div className="details-body">{kids()}</div>
        </details>
      );
    case "mathBlock":
      return a.latex ? (
        <div key={key} className="math-block" dangerouslySetInnerHTML={{ __html: renderMath(String(a.latex), true) }} />
      ) : null;
    case "mathInline":
      return a.latex ? (
        <span key={key} className="math-inline" dangerouslySetInnerHTML={{ __html: renderMath(String(a.latex), false) }} />
      ) : null;
    case "mermaid":
      return a.code ? <Mermaid key={key} code={String(a.code)} /> : null;
    case "embed":
      return <EmbedBlock key={key} node={node} />;
    case "htmlEmbed":
      return a.html ? (
        <figure key={key} className="article-embed">
          <HtmlEmbed html={String(a.html)} height={Number(a.height) || 320} title={String(a.title || "Embedded content")} />
        </figure>
      ) : null;
    case "attachment": {
      const href = safeUrl(a.url, { mailto: false });
      if (!href) return null;
      return (
        <a key={key} className="attachment" href={href} download={String(a.name || "") || true} rel="noopener">
          <span className="attachment-icon" aria-hidden />
          <span className="attachment-name">{String(a.name || "Download")}</span>
          {Number(a.size) > 0 && <span className="attachment-size">{formatBytes(Number(a.size))}</span>}
        </a>
      );
    }
    default:
      return null; // unknown node types are dropped, never rendered raw
  }
}

export default function ArticleContent({ doc, className }: { doc: JSONContent; className?: string }) {
  const ctx: Ctx = { ids: getHeadings(doc).map((h) => h.id), next: 0 };
  return <div className={className ?? "prose-article"}>{(doc.content ?? []).map((n, i) => renderNode(n, ctx, String(i), true))}</div>;
}
