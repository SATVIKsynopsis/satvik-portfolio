"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import {
  ArrowLeft,
  Github,
  Linkedin,
  Mail,
  Twitter,
  ExternalLink,
  Code2,
  Cpu,
  Terminal,
  Globe,
  Award,
  BookOpen,
  Wrench,
} from "lucide-react";
import { projects, satvikProfile } from "@/lib/data";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function HumanMode() {
  return (
    <div className="min-h-screen bg-ide-bg text-ide-text font-sans">
      {/* Header */}
      <header className="border-b border-ide-border bg-ide-panel">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 text-ide-muted hover:text-ide-text transition-colors"
          >
            <ArrowLeft size={18} />
            <span className="text-sm">Back to IDE</span>
          </Link>
          <div className="flex items-center gap-4">
            <a
              href="https://github.com/satvik-upadhyaya"
              target="_blank"
              rel="noopener noreferrer"
              className="text-ide-muted hover:text-ide-text transition-colors"
            >
              <Github size={18} />
            </a>
            <a
              href="https://linkedin.com/in/satvik-upadhyaya"
              target="_blank"
              rel="noopener noreferrer"
              className="text-ide-muted hover:text-ide-text transition-colors"
            >
              <Linkedin size={18} />
            </a>
            <a
              href="mailto:satvik.upadhyaya@example.com"
              className="text-ide-muted hover:text-ide-text transition-colors"
            >
              <Mail size={18} />
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Hero */}
          <motion.section variants={itemVariants} className="mb-16">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-4xl font-bold text-white mb-2">
                  Satvik Upadhyaya
                </h1>
                <p className="text-xl text-ide-accent mb-4">
                  Compiler Engineering Enthusiast
                </p>
                <p className="text-ide-muted max-w-xl leading-relaxed">
                  Computer Science student passionate about compiler internals,
                  programming languages, and systems programming. GSoC 2026
                  contributor at MetaCall, working on Rust compiler internals and
                  HIR-based extraction.
                </p>
              </div>
              <div className="hidden md:block w-24 h-24 rounded-lg bg-ide-panel border border-ide-border flex items-center justify-center">
                <Code2 size={40} className="text-ide-accent" />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mt-6">
              {satvikProfile.languages.map((lang) => (
                <span
                  key={lang}
                  className="px-3 py-1 text-xs bg-ide-panel border border-ide-border rounded-full text-ide-text"
                >
                  {lang}
                </span>
              ))}
            </div>
          </motion.section>

          {/* Experience */}
          <motion.section variants={itemVariants} className="mb-16">
            <div className="flex items-center gap-2 mb-6">
              <Terminal size={20} className="text-ide-accent" />
              <h2 className="text-2xl font-bold text-white">Experience</h2>
            </div>

            <div className="space-y-6">
              <div className="bg-ide-panel border border-ide-border rounded-lg p-6">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="text-lg font-semibold text-white">
                      Google Summer of Code 2026
                    </h3>
                    <p className="text-ide-accent">MetaCall</p>
                  </div>
                  <span className="text-xs text-ide-muted bg-ide-bg px-2 py-1 rounded">
                    2026
                  </span>
                </div>
                <p className="text-ide-muted text-sm leading-relaxed mb-3">
                  Migrated Rust extraction logic toward modern compiler internals
                  by implementing a HIR-based function extraction system for the
                  MetaCall polyglot runtime.
                </p>
                <div className="flex flex-wrap gap-2">
                  {["Rust", "rustc_private", "HIR", "FFI"].map((tech) => (
                    <span
                      key={tech}
                      className="text-xs text-ide-type bg-ide-bg px-2 py-0.5 rounded"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </motion.section>

          {/* Projects */}
          <motion.section variants={itemVariants} className="mb-16">
            <div className="flex items-center gap-2 mb-6">
              <Cpu size={20} className="text-ide-accent" />
              <h2 className="text-2xl font-bold text-white">Projects</h2>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {projects.map((project) => (
                <motion.div
                  key={project.id}
                  whileHover={{ y: -2 }}
                  className="bg-ide-panel border border-ide-border rounded-lg p-6 hover:border-ide-accent/50 transition-colors"
                >
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="text-lg font-semibold text-white">
                      {project.name}
                    </h3>
                    <span className="text-[10px] text-ide-muted bg-ide-bg px-2 py-0.5 rounded uppercase tracking-wider">
                      {project.type}
                    </span>
                  </div>
                  <p className="text-ide-muted text-sm leading-relaxed mb-4">
                    {project.description}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {project.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="text-xs text-ide-keyword bg-ide-bg px-2 py-0.5 rounded"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                  <div className="space-y-1.5">
                    {project.highlights.map((highlight, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2 text-xs text-ide-text"
                      >
                        <span className="text-ide-terminal-green mt-0.5">✓</span>
                        <span>{highlight}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.section>

          {/* Skills */}
          <motion.section variants={itemVariants} className="mb-16">
            <div className="flex items-center gap-2 mb-6">
              <Wrench size={20} className="text-ide-accent" />
              <h2 className="text-2xl font-bold text-white">Skills & Interests</h2>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="bg-ide-panel border border-ide-border rounded-lg p-6">
                <h3 className="text-sm font-semibold text-white mb-3">
                  Core Competencies
                </h3>
                <div className="space-y-2">
                  {[
                    "Compiler Design & Implementation",
                    "Rust Systems Programming",
                    "LLVM & Intermediate Representations",
                    "Language Interoperability (FFI)",
                    "Type Theory & Static Analysis",
                  ].map((skill) => (
                    <div
                      key={skill}
                      className="flex items-center gap-2 text-sm text-ide-text"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-ide-accent" />
                      {skill}
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-ide-panel border border-ide-border rounded-lg p-6">
                <h3 className="text-sm font-semibold text-white mb-3">
                  Research Interests
                </h3>
                <div className="space-y-2">
                  {satvikProfile.interests.map((interest) => (
                    <div
                      key={interest}
                      className="flex items-center gap-2 text-sm text-ide-text"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-ide-type" />
                      {interest}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.section>

          {/* Education */}
          <motion.section variants={itemVariants} className="mb-16">
            <div className="flex items-center gap-2 mb-6">
              <BookOpen size={20} className="text-ide-accent" />
              <h2 className="text-2xl font-bold text-white">Education</h2>
            </div>

            <div className="bg-ide-panel border border-ide-border rounded-lg p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-white">
                    Bachelor of Technology in Computer Science
                  </h3>
                  <p className="text-ide-accent">KIIT University</p>
                </div>
                <span className="text-xs text-ide-muted bg-ide-bg px-2 py-1 rounded">
                  2024 — 2028
                </span>
              </div>
            </div>
          </motion.section>

          {/* Contact */}
          <motion.section variants={itemVariants} className="mb-16">
            <div className="flex items-center gap-2 mb-6">
              <Globe size={20} className="text-ide-accent" />
              <h2 className="text-2xl font-bold text-white">Contact</h2>
            </div>

            <div className="bg-ide-panel border border-ide-border rounded-lg p-6">
              <p className="text-ide-muted mb-4">
                Open to compiler engineering roles, open source collaborations,
                and research opportunities.
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="mailto:satvik.upadhyaya@example.com"
                  className="flex items-center gap-2 px-4 py-2 bg-ide-bg border border-ide-border rounded hover:border-ide-accent transition-colors text-sm"
                >
                  <Mail size={14} />
                  Email
                  <a
                  href="mailto:satvikbu@outlook.com"
                  />
                </a>
                <a
                  href="https://github.com/SATVIKsynopsis"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 bg-ide-bg border border-ide-border rounded hover:border-ide-accent transition-colors text-sm"
                >
                  <Github size={14} />
                  GitHub
                </a>
                <a
                  href="https://www.linkedin.com/in/satvik-upadhyaya-073978334/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 bg-ide-bg border border-ide-border rounded hover:border-ide-accent transition-colors text-sm"
                >
                  <Linkedin size={14} />
                  LinkedIn
                </a>
                <a
                  href="https://x.com/SatvikUpadhyaya"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 bg-ide-bg border border-ide-border rounded hover:border-ide-accent transition-colors text-sm"
                >
                  <Twitter size={14} />
                  Twitter
                  <a
                  href="https://x.com/SatvikUpadhyaya"
                  />
                </a>
              </div>
            </div>
          </motion.section>

          {/* Footer */}
          <motion.footer
            variants={itemVariants}
            className="text-center text-xs text-ide-muted pt-8 border-t border-ide-border"
          >
            <p>
              Built with Next.js, TypeScript, Tailwind CSS, and Framer Motion
            </p>
            <p className="mt-1">
              © 2026 Satvik Upadhyaya. All rights reserved.
            </p>
          </motion.footer>
        </motion.div>
      </main>
    </div>
  );
}
