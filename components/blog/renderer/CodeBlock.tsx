import { highlightLines, languageLabel } from "@/lib/blog/highlight";
import { parseLineRanges } from "@/lib/blog/content";
import CopyButton from "./CopyButton";

export type CodeBlockProps = {
  code: string;
  language?: string | null;
  filename?: string | null;
  highlight?: string | null;
  lineNumbers?: boolean;
  wrap?: boolean;
  diff?: boolean;
};

type Marker = "add" | "del" | null;

export default function CodeBlock({ code, language, filename, highlight, lineNumbers = true, wrap = false, diff = false }: CodeBlockProps) {
  const raw = code.replace(/\n$/, "").split("\n");
  const markers: Marker[] = raw.map((l) => (!diff ? null : l.startsWith("+") ? "add" : l.startsWith("-") ? "del" : null));
  const body = diff ? raw.map((l) => (/^[+\- ]/.test(l) ? l.slice(1) : l)) : raw;
  const lines = highlightLines(body.join("\n"), language);
  const marked = parseLineRanges(highlight);
  // Copying a diff gives you the "after" version, which is what you'd paste into a file.
  const copyText = diff ? body.filter((_, i) => markers[i] !== "del").join("\n") : raw.join("\n");
  const label = languageLabel(language);

  return (
    <figure className="code-block not-prose" data-wrap={wrap || undefined} data-numbers={lineNumbers || undefined}>
      <figcaption className="code-header">
        {filename ? (
          <span className="code-filename" title={filename}>
            {filename}
          </span>
        ) : (
          <span className="code-lang">{label}</span>
        )}
        <span className="code-header-end">
          {filename && <span className="code-lang">{label}</span>}
          <CopyButton text={copyText} />
        </span>
      </figcaption>
      <pre className="hljs" tabIndex={0} aria-label={filename ? `Code: ${filename}` : `${label} code`}>
        <code>
          {lines.map((segs, i) => (
            <span key={i} className="line" data-hl={marked.has(i + 1) || undefined} data-diff={markers[i] ?? undefined}>
              {lineNumbers && (
                <span className="ln" aria-hidden>
                  {i + 1}
                </span>
              )}
              {diff && (
                <span className="dm" aria-hidden>
                  {markers[i] === "add" ? "+" : markers[i] === "del" ? "−" : " "}
                </span>
              )}
              <span className="lc">
                {segs.length ? segs.map((s, j) => (s.cls ? <span key={j} className={s.cls}>{s.text}</span> : s.text)) : "​"}
              </span>
            </span>
          ))}
        </code>
      </pre>
    </figure>
  );
}
