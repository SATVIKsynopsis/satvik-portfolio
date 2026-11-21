// One highlighter for both the editor and the published article, so code looks identical in each.
import { common, createLowlight } from "lowlight";
import armasm from "highlight.js/lib/languages/armasm";
import clojure from "highlight.js/lib/languages/clojure";
import cmake from "highlight.js/lib/languages/cmake";
import dart from "highlight.js/lib/languages/dart";
import dockerfile from "highlight.js/lib/languages/dockerfile";
import elixir from "highlight.js/lib/languages/elixir";
import erlang from "highlight.js/lib/languages/erlang";
import fsharp from "highlight.js/lib/languages/fsharp";
import haskell from "highlight.js/lib/languages/haskell";
import julia from "highlight.js/lib/languages/julia";
import latex from "highlight.js/lib/languages/latex";
import llvm from "highlight.js/lib/languages/llvm";
import lisp from "highlight.js/lib/languages/lisp";
import mipsasm from "highlight.js/lib/languages/mipsasm";
import nginx from "highlight.js/lib/languages/nginx";
import nix from "highlight.js/lib/languages/nix";
import ocaml from "highlight.js/lib/languages/ocaml";
import powershell from "highlight.js/lib/languages/powershell";
import protobuf from "highlight.js/lib/languages/protobuf";
import scala from "highlight.js/lib/languages/scala";
import scheme from "highlight.js/lib/languages/scheme";
import verilog from "highlight.js/lib/languages/verilog";
import x86asm from "highlight.js/lib/languages/x86asm";
import type { Element, ElementContent, Root } from "hast";

export const lowlight = createLowlight(common);
lowlight.register({
  armasm,
  clojure,
  cmake,
  dart,
  dockerfile,
  elixir,
  erlang,
  fsharp,
  haskell,
  julia,
  latex,
  llvm,
  lisp,
  mipsasm,
  nginx,
  nix,
  ocaml,
  powershell,
  protobuf,
  scala,
  scheme,
  verilog,
  x86asm,
});
lowlight.registerAlias({ rust: ["rs"], typescript: ["tsx"], javascript: ["jsx"], bash: ["sh", "zsh"], cpp: ["c++", "hpp", "cc"], ini: ["toml"] });

export const LANGUAGES: { value: string; label: string }[] = [
  { value: "plaintext", label: "Plain text" },
  { value: "rust", label: "Rust" },
  { value: "c", label: "C" },
  { value: "cpp", label: "C++" },
  { value: "go", label: "Go" },
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "python", label: "Python" },
  { value: "java", label: "Java" },
  { value: "kotlin", label: "Kotlin" },
  { value: "swift", label: "Swift" },
  { value: "csharp", label: "C#" },
  { value: "haskell", label: "Haskell" },
  { value: "ocaml", label: "OCaml" },
  { value: "fsharp", label: "F#" },
  { value: "scala", label: "Scala" },
  { value: "elixir", label: "Elixir" },
  { value: "erlang", label: "Erlang" },
  { value: "clojure", label: "Clojure" },
  { value: "lisp", label: "Lisp" },
  { value: "scheme", label: "Scheme" },
  { value: "julia", label: "Julia" },
  { value: "dart", label: "Dart" },
  { value: "ruby", label: "Ruby" },
  { value: "php", label: "PHP" },
  { value: "lua", label: "Lua" },
  { value: "perl", label: "Perl" },
  { value: "r", label: "R" },
  { value: "objectivec", label: "Objective-C" },
  { value: "llvm", label: "LLVM IR" },
  { value: "x86asm", label: "x86 Assembly" },
  { value: "armasm", label: "ARM Assembly" },
  { value: "mipsasm", label: "MIPS Assembly" },
  { value: "wasm", label: "WebAssembly" },
  { value: "verilog", label: "Verilog" },
  { value: "bash", label: "Bash" },
  { value: "shell", label: "Shell session" },
  { value: "powershell", label: "PowerShell" },
  { value: "sql", label: "SQL" },
  { value: "graphql", label: "GraphQL" },
  { value: "json", label: "JSON" },
  { value: "yaml", label: "YAML" },
  { value: "ini", label: "TOML / INI" },
  { value: "xml", label: "HTML / XML" },
  { value: "css", label: "CSS" },
  { value: "scss", label: "SCSS" },
  { value: "markdown", label: "Markdown" },
  { value: "latex", label: "LaTeX" },
  { value: "dockerfile", label: "Dockerfile" },
  { value: "makefile", label: "Makefile" },
  { value: "cmake", label: "CMake" },
  { value: "nix", label: "Nix" },
  { value: "nginx", label: "Nginx" },
  { value: "protobuf", label: "Protobuf" },
  { value: "diff", label: "Diff" },
];

export const languageLabel = (value: string | null | undefined) =>
  LANGUAGES.find((l) => l.value === value)?.label ?? (value || "Plain text");

export type CodeSegment = { text: string; cls: string };

function flatten(nodes: ElementContent[], classes: string[], out: CodeSegment[]) {
  for (const n of nodes) {
    if (n.type === "text") out.push({ text: n.value, cls: classes.join(" ") });
    else if (n.type === "element") {
      const own = (n as Element).properties?.className;
      const next = Array.isArray(own) ? [...classes, ...own.map(String)] : classes;
      flatten((n as Element).children, next, out);
    }
  }
}

/** Highlights code and splits the token stream into lines, keeping classes across line breaks. */
export function highlightLines(code: string, language: string | null | undefined): CodeSegment[][] {
  let tree: Root;
  const lang = language && language !== "plaintext" && lowlight.registered(language) ? language : null;
  try {
    tree = lang ? lowlight.highlight(lang, code) : { type: "root", children: [{ type: "text", value: code }] };
  } catch {
    tree = { type: "root", children: [{ type: "text", value: code }] };
  }
  const segs: CodeSegment[] = [];
  flatten(tree.children as ElementContent[], [], segs);
  const lines: CodeSegment[][] = [[]];
  for (const seg of segs) {
    const parts = seg.text.split("\n");
    parts.forEach((p, i) => {
      if (i > 0) lines.push([]);
      if (p) lines[lines.length - 1].push({ text: p, cls: seg.cls });
    });
  }
  return lines;
}
