import { FileNode, Project, PipelineNode, SatvikLangProfile } from "./types";

export const fileTree: FileNode[] = [
  {
    id: "about",
    name: "about.satvik",
    type: "file",
    language: "satvik",
    content: `profile Satvik {
  name: "Satvik Upadhyaya"

  role:
    "Systems Engineer | Rust | Compiler Engineering"

  focus:
    [
      "Compiler Engineering"
      "Rust Systems Programming"
      "Distributed Systems"
      "Backend Engineering"
    ]

  languages: [
    Rust,
    C++,
    C,
    TypeScript,
    Haskell
  ]

  interests: [
    "rustc internals",
    "HIR/MIR",
    "Programming Languages",
    "Compiler Infrastructure",
    "Open Source"
  ]

  currently:
    "GSoC 2026 @ MetaCall"
}`,
  },
  {
    id: "projects",
    name: "projects/",
    type: "folder",
    isOpen: true,
    children: [
      {
        id: "metacall",
        name: "metacall.rs",
        type: "file",
        language: "rust",
        content: `// MetaCall Rust Loader
// GSoC 2026

// Modernizing the Rust loader around newer
// rustc compiler internals.

pub struct RustLoader {
    compiler: RustCompiler,
    extraction_pass: HIRExtractor,
}

impl RustLoader {
    pub fn extract_functions(
        &mut self,
        crate_root: &Path,
    ) -> Result<Vec<FunctionDef>> {
        // Extract definitions from HIR
        let hir = self.compiler.load_hir(crate_root)?;

        self.extraction_pass
            .visit_crate(hir);

        Ok(self.extraction_pass
            .collected_functions())
    }
}

// Work includes:
// - rustc API migration
// - HIR-based extraction
// - generic/template support
// - patched Rust toolchain
// - CI integration`,
      },
      {
        id: "deplay",
        name: "deplay.rs",
        type: "file",
        language: "rust",
        content: `// Deplay
// Developer-focused pre-deployment sandbox

use axum::Router;

pub struct Deplay {
    backend: Router,
    repository_pipeline: RepositoryPipeline,
    ai_analyzer: BedrockAnalyzer,
    artifact_store: S3Store,
}

impl Deplay {
    pub async fn analyze_repository(
        &self,
        repository: Repository,
    ) -> AnalysisResult {
        let source = self
            .repository_pipeline
            .ingest(repository)
            .await?;

        let analysis = self
            .ai_analyzer
            .analyze(source)
            .await?;

        self.artifact_store
            .store(analysis.clone())
            .await?;

        Ok(analysis)
    }
}`,
      },
      {
        id: "ferrumchat",
        name: "ferrumchat.rs",
        type: "file",
        language: "rust",
        content: `// FerrumChat
// Real-time chat application

use axum::Router;

pub struct FerrumChat {
    server: Router,
    websocket: WebSocketManager,
}

impl FerrumChat {
    pub async fn start(&self) -> Result<()> {
        self.websocket
            .initialize()
            .await?;

        self.server
            .serve()
            .await?;

        Ok(())
    }
}

// Stack:
// Rust
// Axum
// WebSockets
// React`,
      },
      {
        id: "kiit-saathi",
        name: "kiit-saathi.ts",
        type: "file",
        language: "typescript",
        content: `// KIIT Saathi
// Student companion platform

interface StudentPlatform {
  courses: Course[];
  faculty: Faculty[];
  societies: Society[];
  resources: Resource[];
}

const platform: StudentPlatform = {
  courses: [],
  faculty: [],
  societies: [],
  resources: [],
};

// Built with:
// React
// TypeScript
// Supabase

// Student Developer
// Web Team`,
      },
      {
        id: "rustc",
        name: "rustc-contribution.rs",
        type: "file",
        language: "rust",
        content: `// rust-lang/rust contribution
//
// Fixed an internal compiler error triggered by
// unsafe binders inside extern "C" blocks.

fn compiler_diagnostic() {
    // Replaced an internal todo panic
    // with a proper compiler diagnostic.

    // Added a UI regression test.
    // Migrated diagnostic to rustc's Fluent system.
}`,
      },
      {
        id: "icu4x",
        name: "icu4x.rs",
        type: "file",
        language: "rust",
        content: `// ICU4X contributions
//
// Contributions to unicode-org/icu4x.
//
// - CollatorBorrowed::new_root()
// - Fixed integer overflow in DateDuration
// - Added Klingon datagen fallback tests
//
// 8+ PRs merged`,
      },
    ],
  },
  {
    id: "research",
    name: "research/",
    type: "folder",
    isOpen: false,
    children: [
      {
        id: "hir-extraction",
        name: "hir-extraction.md",
        type: "file",
        language: "markdown",
        content: `# HIR-Based Function Extraction

## Context

Part of the MetaCall Rust loader modernization
work for GSoC 2026.

## Why HIR?

HIR provides a lowered representation of
Rust programs after syntactic desugaring.

It exposes compiler-level information that is
useful for extracting functions, signatures,
generic parameters and other definitions.

## Implementation

The loader uses rustc compiler internals to
access HIR and traverse definitions through
DefId-based lookup.

The implementation also needs to retain
metadata-based extraction for compiled
package/rlib inputs.

## Key Areas

- rustc_private
- HIR
- DefId
- TyCtxt
- compiler metadata
- generic functions
- FFI extraction`,
      },
      {
        id: "rustc-internals",
        name: "rustc-internals.md",
        type: "file",
        language: "markdown",
        content: `# rustc Internals

## Areas of Interest

- TyCtxt
- Query system
- HIR
- MIR
- rustc_driver
- rustc_interface
- rustc_middle
- compiler metadata

## HIR

High-Level Intermediate Representation.

Used for compiler analyses after lowering
and desugaring from the AST.

## MIR

Mid-Level Intermediate Representation.

A control-flow-oriented representation used
for analyses such as borrow checking and
later compiler transformations.

## Current Work

Understanding how rustc internals evolve
between compiler releases and adapting
projects that depend on private compiler APIs.`,
      },
      {
        id: "open-source",
        name: "open-source.md",
        type: "markdown",
        content: `# Open Source Work

## MetaCall

GSoC 2026 contributor working on the
MetaCall Rust loader and modern rustc
integration.

## Rust

Contributed a compiler fix for an internal
compiler error involving unsafe binders
inside extern "C" blocks.

## ICU4X

Contributed multiple fixes and improvements,
including CollatorBorrowed support, a
DateDuration integer overflow fix and
Klingon datagen fallback tests.

## Philosophy

Learn by working close to the systems I
want to understand.`,
      },
    ],
  },
  {
    id: "notes",
    name: "notes/",
    type: "folder",
    isOpen: false,
    children: [
      {
        id: "compiler-notes",
        name: "compiler-notes.txt",
        type: "text",
        language: "text",
        content: `Compiler Notes
===============

AST
---
Concrete syntax tree produced from source.

HIR
---
Lowered and desugared representation.

MIR
---
Control-flow-oriented intermediate representation.

LLVM IR
--------
Low-level intermediate representation used
for optimization and code generation.

Rust Compiler
-------------
rustc_private APIs expose internal compiler
components such as:

- rustc_hir
- rustc_middle
- rustc_interface
- rustc_driver

Current interests:
- compiler internals
- HIR/MIR
- rustc evolution
- programming languages
- systems programming`,
      },
      {
        id: "gsoc-2026",
        name: "gsoc-2026.md",
        type: "markdown",
        content: `# GSoC 2026

Project:
MetaCall Rust Loader

Focus:
Modernizing Rust compiler integration.

Work includes:

- rustc API migration
- HIR-based extraction
- generic/template support
- patched Rust toolchain
- CI integration
- compiler compatibility

The goal is to keep the Rust loader working
with modern rustc internals while improving
the extraction architecture.`,
      },
    ],
  },
  {
    id: "contact",
    name: "contact",
    type: "file",
    language: "text",
    content: `Satvik Upadhyaya
==================

Email:
satvikbu@outlook.com

GitHub:
https://github.com/SATVIKsynopsis

LinkedIn:
https://www.linkedin.com/in/satvik-upadhyaya-073978334

Open to:
- Compiler engineering
- Rust systems work
- Open source collaboration
- Systems programming
- Backend engineering`,
  },
];

export const projects: Project[] = [
  {
    id: "metacall",
    name: "MetaCall Rust Loader",
    fileName: "metacall.rs",
    type: "GSoC 2026 / Open Source",
    technologies: [
      "Rust",
      "rustc_private",
      "HIR",
      "CMake",
      "LLVM",
    ],
    description:
      "Modernizing MetaCall's Rust loader around newer rustc internals, including HIR-based extraction and compiler compatibility work.",
    highlights: [
      "Migrated 12+ breaking rustc API changes",
      "Implemented HIR-based function extraction",
      "Added support for generic/template functions",
      "Built a patched Rust toolchain to remove a TLS blocker",
      "Integrated the patched toolchain into CI",
      "Passed all 6 MetaCall Rust integration tests locally",
    ],
    code: `pub fn extract_functions(
    &mut self,
    crate_root: &Path,
) -> Result<Vec<FunctionDef>> {
    let hir = self.compiler.load_hir(crate_root)?;
    self.extraction_pass.visit_crate(hir);

    Ok(self.extraction_pass
        .collected_functions())
}`,
  },
  {
    id: "deplay",
    name: "Deplay",
    fileName: "deplay.rs",
    type: "Developer Infrastructure",
    technologies: [
      "Rust",
      "Axum",
      "AWS Bedrock",
      "AWS S3",
      "GitHub",
    ],
    description:
      "A developer-focused pre-deployment sandbox that analyzes GitHub repositories and runs automated analysis before deployment.",
    highlights: [
      "Built the backend in Rust with Axum",
      "Implemented repository ingestion pipelines",
      "Integrated AWS Bedrock for AI-powered analysis",
      "Used AWS S3 for execution artifacts",
    ],
    code: `pub async fn analyze_repository(
    &self,
    repository: Repository,
) -> AnalysisResult {
    let source = self
        .repository_pipeline
        .ingest(repository)
        .await?;

    self.ai_analyzer
        .analyze(source)
        .await
}`,
  },
  {
    id: "ferrumchat",
    name: "FerrumChat",
    fileName: "ferrumchat.rs",
    type: "Rust Backend",
    technologies: [
      "Rust",
      "Axum",
      "WebSockets",
      "React",
    ],
    description:
      "A real-time chat application built around a Rust backend and WebSocket communication.",
    highlights: [
      "Built backend services in Rust",
      "Used Axum for HTTP routing",
      "Implemented WebSocket communication",
      "Connected the backend to a React frontend",
    ],
    code: `pub async fn start(&self) -> Result<()> {
    self.websocket.initialize().await?;
    self.server.serve().await?;
    Ok(())
}`,
  },
  {
    id: "kiit-saathi",
    name: "KIIT Saathi",
    fileName: "kiit-saathi.ts",
    type: "Student Developer / Web Team",
    technologies: [
      "React",
      "TypeScript",
      "Supabase",
    ],
    description:
      "A student-focused platform built to provide KIIT students with useful academic and campus information.",
    highlights: [
      "Built landing page and core web interfaces",
      "Implemented society-related sections",
      "Built course and faculty information interfaces",
      "Worked with React, TypeScript and Supabase",
    ],
    code: `interface StudentPlatform {
  courses: Course[];
  faculty: Faculty[];
  societies: Society[];
  resources: Resource[];
}`,
  },
  {
    id: "rustc",
    name: "Rust Compiler Contribution",
    fileName: "rustc-contribution.rs",
    type: "Open Source Contribution",
    technologies: [
      "Rust",
      "rustc",
      "Compiler Diagnostics",
      "Fluent",
    ],
    description:
      "A contribution to rust-lang/rust fixing an internal compiler error involving unsafe binders inside extern \"C\" blocks.",
    highlights: [
      "Replaced an internal todo panic with a proper diagnostic",
      "Added a UI regression test",
      "Migrated the diagnostic to rustc's Fluent system",
    ],
    code: `// Internal compiler error:
//
// unsafe binder inside extern "C" block
//
// Fixed with a proper diagnostic
// and a regression test.`,
  },
  {
    id: "icu4x",
    name: "ICU4X Contributions",
    fileName: "icu4x.rs",
    type: "Open Source Contribution",
    technologies: [
      "Rust",
      "ICU4X",
      "Unicode",
      "Testing",
    ],
    description:
      "Contributions to Unicode's ICU4X project across internationalization APIs, correctness fixes and test coverage.",
    highlights: [
      "8+ PRs merged",
      "Implemented CollatorBorrowed::new_root()",
      "Fixed integer overflow in DateDuration",
      "Added Klingon datagen fallback tests",
    ],
    code: `// ICU4X contributions
//
// CollatorBorrowed::new_root()
// DateDuration overflow fix
// Klingon datagen fallback tests`,
  },
];

export const pipelineNodes: PipelineNode[] = [
  {
    id: "source",
    label: "Source",
    description: "Raw SatvikLang source code",
    details: [
      "UTF-8 encoded source files",
      "SatvikLang syntax (.satvik extension)",
      "Profile declarations and blocks",
    ],
  },
  {
    id: "lexer",
    label: "Lexer",
    description: "Tokenization of source code",
    details: [
      "Converts characters into tokens",
      "Handles identifiers, keywords and literals",
      "Produces a token stream for the parser",
    ],
  },
  {
    id: "parser",
    label: "Parser",
    description: "Syntax analysis and AST generation",
    details: [
      "Parses the token stream",
      "Builds an Abstract Syntax Tree",
      "Reports syntax errors with source locations",
    ],
  },
  {
    id: "ast",
    label: "AST",
    description: "Abstract Syntax Tree representation",
    details: [
      "Represents the structure of source code",
      "Contains profile, block and item nodes",
      "Preserves source-level structure",
    ],
  },
  {
    id: "hir",
    label: "HIR",
    description: "High-Level Intermediate Representation",
    details: [
      "Represents a lowered and desugared program",
      "Removes much of the surface syntax complexity",
      "Useful for semantic analysis",
      "Inspired by the representation used inside rustc",
    ],
  },
  {
    id: "mir",
    label: "MIR",
    description: "Mid-Level Intermediate Representation",
    details: [
      "Control-flow-oriented representation",
      "Makes program execution paths explicit",
      "Inspired by Rust's MIR",
      "Useful for analysis and optimization",
    ],
  },
  {
    id: "llvm-ir",
    label: "LLVM IR",
    description: "Low-level intermediate representation",
    details: [
      "Platform-independent IR",
      "SSA-based representation",
      "Target for LLVM optimization passes",
      "Can be lowered toward native machine code",
    ],
  },
  {
    id: "output",
    label: "Output",
    description: "Compiled executable output",
    details: [
      "Generated machine code",
      "Linked with required runtime components",
      "Ready for execution",
    ],
  },
];

export const satvikProfile: SatvikLangProfile = {
  name: "Satvik Upadhyaya",
  focus: "Compiler Engineering",
  languages: [
    "Rust",
    "C++",
    "C",
    "TypeScript",
    "Haskell",
  ],
  projects: [
    "MetaCall",
    "Deplay",
    "FerrumChat",
    "KIIT Saathi",
    "Rust",
    "ICU4X",
  ],
  interests: [
    "rustc internals",
    "HIR",
    "MIR",
    "Programming Languages",
    "Compiler Infrastructure",
    "Systems Programming",
    "Open Source",
  ],
};

export const compilerStages = [
  {
    name: "Lexical Analysis",
    status: "completed" as const,
    output: "Generated 47 tokens",
  },
  {
    name: "Parsing",
    status: "completed" as const,
    output: "AST: 12 nodes, depth 4",
  },
  {
    name: "HIR Lowering",
    status: "completed" as const,
    output: "Lowered to 8 HIR items",
  },
  {
    name: "Type Checking",
    status: "completed" as const,
    output: "All types resolved ✓",
  },
  {
    name: "MIR Generation",
    status: "completed" as const,
    output: "CFG with 5 basic blocks",
  },
  {
    name: "Borrow Check",
    status: "completed" as const,
    output: "No ownership violations",
  },
  {
    name: "LLVM IR Generation",
    status: "completed" as const,
    output: "Generated 142 LLVM instructions",
  },
  {
    name: "Code Generation",
    status: "completed" as const,
    output: "Binary: satvik-profile (x86_64)",
  },
];

export const terminalCommands = [
  {
    command: "describe satvik",
    description: "Display profile information",
  },
  {
    command: "show projects",
    description: "List projects and contributions",
  },
  {
    command: "inspect metacall",
    description: "Show MetaCall GSoC project details",
  },
  {
    command: "inspect deplay",
    description: "Show Deplay project details",
  },
  {
    command: "inspect ferrumchat",
    description: "Show FerrumChat project details",
  },
  {
    command: "inspect rustc",
    description: "Show Rust compiler contribution",
  },
  {
    command: "inspect icu4x",
    description: "Show ICU4X contributions",
  },
  {
    command: "inspect kiit-saathi",
    description: "Show KIIT Saathi project details",
  },
  {
    command: "compile journey",
    description: "Run the compiler-style career pipeline",
  },
  {
    command: "run satviklang",
    description: "Compile and execute the SatvikLang profile",
  },
  {
    command: "clear",
    description: "Clear terminal",
  },
  {
    command: "help",
    description: "Show available commands",
  },
];

