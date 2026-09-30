// Single source of truth for everything shown on the site.
// Empty strings / empty arrays are intentional blanks — fill them in and the UI picks them up.
// Anything left empty is hidden gracefully instead of rendering a broken link.

export const profile = {
  name: "Satvik Upadhyaya",
  firstName: "Satvik",
  role: "Systems Engineer · Rust · C/C++ · Compiler Engineering",
  greeting: "Hello, my name is",
  tagline:
    "Systems engineer who learns by working close to the machine - Rust, C/C++, compilers and rustc internals. Currently a GSoC 2026 contributor at MetaCall, modernizing its Rust loader. Sometimes Functional programming as well.",
  email: "satvikbu@outlook.com",
  // Put images in /public and reference them like "/avatar.webp". Leave empty to show the monogram.
  avatar: { light: "/avatar.png", dark: "" },
  resumeUrl: "https://drive.google.com/file/d/1oP75M_jNVjlLOIlaqqJTCHHhDFKXeehJ/view?usp=sharing",
  location: "", // TODO
  siteUrl: "", // TODO: deployed URL, used for metadata
};

export const socials = {
  github: "https://github.com/SATVIKsynopsis",
  linkedin: "https://www.linkedin.com/in/satvik-upadhyaya-073978334",
  x: "https://x.com/idontcompile",
  medium: "", // TODO: blog / Medium / dev.to
};

// Shown in the hero strip. Add `logo: "/logos/rust.svg"` to use an image instead of the wordmark.
export const organizations: { name: string; logo?: string }[] = [
  { name: "Google Summer of Code" },
  { name: "MetaCall" },
  { name: "ThriftX" },
  { name: "The Rust Project" },
  { name: "Unicode ICU4X" },
  { name: "KIIT Saathi" },
];

export type Experience = {
  period: string;
  role: string;
  org: string;
  description: string;
  highlights?: string[];
  tech?: string;
  size: "large" | "wide";
};

export const experience: Experience[] = [
  {
    period: "2026",
    role: "Google Summer of Code Contributor",
    org: "MetaCall",
    description:
      "Modernizing MetaCall's Rust loader around newer rustc internals with HIR-based function extraction.",
    highlights: [
      "Migrated 12+ breaking rustc API changes",
      "HIR-based extraction with generic/template support",
      "Patched Rust toolchain to remove a TLS blocker, wired into CI",
    ],
    tech: "Rust · rustc_private · HIR · CMake · LLVM",
    size: "large",
  },
  {
    period: "Oct 2025 — Feb 2026",
    role: "Junior Web Developer",
    org: "ThriftX",
    description:
      "Primary backend developer (and part-time frontend) for a marketplace for thrifted clothing. ThriftX has since shut down.",
    highlights: [
      "Razorpay payment integration from checkout to order confirmation",
      "Optimistic & pessimistic locking to fix race conditions in concurrent orders",
      "Shipping integrations with Shiprocket and Fship",
    ],
    tech: "Next.js · Tailwind · Firebase · Razorpay · Shiprocket · Fship",
    size: "large",
  },
  {
    period: "", // TODO: dates
    role: "Student Developer, Web Team",
    org: "KIIT Saathi",
    description: "Built the landing page, societies, course and faculty interfaces with React, TypeScript and Supabase.",
    size: "wide",
  },
  {
    period: "2024 — 2028",
    role: "B.Tech, Computer Science",
    org: "KIIT University",
    description: "", // TODO: CGPA, coursework, clubs
    size: "wide",
  },
];

export type Contribution = {
  period: string;
  org: string;
  title: string;
  description: string;
  highlights?: string[];
  url: string;
};

export const openSource: Contribution[] = [
  {
    period: "Feb — Jul 2026",
    org: "metacall/core",
    title: "Rust loader refactor (GSoC 2026)",
    description:
      "Reworked MetaCall's Rust loader around modern rustc internals, from the compiler pipeline down to build setup and test coverage.",
    highlights: [
      "Refactored the loader's compiler pipeline and simplified rustc integration (#716)",
      "Removed the hard dependency on RLS and wired it through CMake (#637); added BUILDING.md for rs_loader setup (#628)",
      "Rust conversion tests (#824, #826), sanitizer fix (#821) and warning/format cleanups (#817, #830, #843)",
    ],
    url: "https://github.com/metacall/core/pulls?q=is%3Apr+author%3ASATVIKsynopsis+is%3Amerged",
  },
  {
    period: "2026",
    org: "metacall/rust-toolchain",
    title: "Patched Rust toolchain for embedding",
    description:
      "Rust PR #78201 stopped the compiler's standard libraries from being loaded dynamically, which breaks plugin runtimes like MetaCall. Rebuilt the toolchain without that restriction so no LD_PRELOAD workaround is needed, with Docker builds and CI releases.",
    url: "https://github.com/metacall/rust-toolchain",
  },
  {
    period: "", // TODO: date
    org: "rust-lang/rust",
    title: "Fixed an ICE for unsafe binders in extern \"C\" blocks",
    description:
      "Replaced an internal todo panic with a proper compiler diagnostic, added a UI regression test and migrated the diagnostic to rustc's Fluent system.",
    url: "", // TODO: PR link
  },
  {
    period: "Nov 2025 — Feb 2026",
    org: "unicode-org/icu4x",
    title: "9+ PRs merged across calendar & collation",
    description:
      "Contributions to Unicode's internationalization library, spanning date arithmetic, collation correctness and test infrastructure.",
    highlights: [
      "Calendar: ISO 8601 date duration parsing (#7355), DateDuration overflow fix, Date::try_add_with_options snapshot tests (#7226), Date::try_from_fields code-size example (#7297)",
      "Collation: CollatorBorrowed::new_root(), shared helper asserting consistency across comparison paths (#7499)",
      "Test data: migrated UDHR files to test-corpora (#7458), Arabic & Hebrew normalization (#7571), Klingon tlh-001 test options (#7643)",
    ],
    url: "https://github.com/unicode-org/icu4x/pulls?q=is%3Apr+author%3ASATVIKsynopsis+is%3Amerged",
  },
];

export type Project = {
  name: string;
  description: string;
  tech: string;
  language: string;
  github: string;
  live: string;
};

export const projects: Project[] = [
  {
    name: "Deplay",
    description:
      "Developer-focused pre-deployment sandbox that ingests GitHub repositories and runs AI-powered analysis before you ship.",
    tech: "Axum · AWS Bedrock · S3",
    language: "Rust",
    github: "", // TODO
    live: "https://deplay-theta.vercel.app/",
  },
  {
    name: "FerrumChat",
    description: "Real-time chat application with a Rust backend, Axum routing and WebSocket communication to a React frontend.",
    tech: "Axum · WebSockets · React",
    language: "Rust",
    github: "", // TODO
    live: "https://ferri-front.vercel.app/",
  },
  {
    name: "MetaCall Rust Loader",
    description:
      "Rust loader for the MetaCall polyglot runtime, rebuilt on rustc_private and HIR for modern compiler compatibility.",
    tech: "rustc_private · HIR · CMake · LLVM",
    language: "Rust",
    github: "https://github.com/metacall/core",
    live: "",
  },
  {
    name: "KIIT Saathi",
    description: "Student companion platform giving KIIT students courses, faculty, societies and campus resources in one place.",
    tech: "React · Supabase",
    language: "TypeScript",
    github: "", // TODO
    live: "https://www.kiitsaathi.in/",
  },
];

export const skills: { label: string; items: string[] }[] = [
  { label: "Languages", items: ["Rust", "C++", "C", "TypeScript", "Haskell"] },
  { label: "Compilers", items: ["rustc internals", "HIR / MIR", "LLVM", "Diagnostics", "FFI"] },
  { label: "Systems & Backend", items: ["Axum", "WebSockets", "Concurrency Control", "Payments (Razorpay)", "AWS Bedrock", "AWS S3", "Distributed Systems"] },
  { label: "Web & Tooling", items: ["Next.js", "React", "Tailwind CSS", "Firebase", "Supabase", "CMake", "CI", "Git"] },
];

export type Writing = {
  date: string; // ISO, e.g. "2026-05-01"
  displayDate: string; // e.g. "May 2026"
  title: string;
  excerpt: string;
  url: string;
};

// TODO: add articles. The Writing section and nav link appear automatically once this is non-empty.
export const writing: Writing[] = [];
