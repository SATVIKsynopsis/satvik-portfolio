import type { Term } from "./types";

const c = (id: string, name: string, description = ""): Term => ({ id, kind: "category", name, description });
const s = (id: string, name: string, description: string): Term => ({ id, kind: "collection", name, description });

/** Starting taxonomy, written to storage on first use. After that, edit it in /blog/admin/resources. */
export const DEFAULT_TERMS: Term[] = [
  c("compiler-fundamentals", "Compiler Fundamentals"),
  c("lexing-parsing", "Lexing & Parsing"),
  c("automata-theory", "Automata Theory"),
  c("semantic-analysis", "Semantic Analysis"),
  c("intermediate-representations", "Intermediate Representations"),
  c("compiler-optimization", "Compiler Optimization"),
  c("code-generation", "Code Generation"),
  c("llvm-toolchains", "LLVM & Toolchains"),
  c("language-design", "Programming Language Design"),
  c("books-courses", "Books & Courses"),

  s("foundational-books", "Foundational Books", "The texts most compiler engineers end up owning. Start with one and keep the rest within reach."),
  s("compiler-theory", "Compiler Theory", "Automata, grammars, type systems and semantics: the ideas every front end is built on."),
  s("compiler-implementation", "Compiler Implementation", "From characters to machine code, one pass at a time."),
  s("compiler-infrastructure", "Compiler Infrastructure", "The toolchains, back ends and generators real compilers are built with."),
  s("learning-resources", "Learning Resources", "Courses, free textbooks, talks, blogs and interactive tools for studying on your own."),
];
