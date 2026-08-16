"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, RotateCcw, Check, Circle, ArrowRight } from "lucide-react";
import { satvikProfile, compilerStages } from "@/lib/data";
import { cn, delay } from "@/lib/utils";

type StageStatus = "pending" | "running" | "completed";

interface Stage {
  name: string;
  status: StageStatus;
  output: string;
}

export default function SatvikLangEditor() {
  const [isCompiling, setIsCompiling] = useState(false);
  const [stages, setStages] = useState<Stage[]>(
    compilerStages.map((s) => ({ ...s, status: "pending" as StageStatus }))
  );
  const [showOutput, setShowOutput] = useState(false);

  const runCompilation = async () => {
    setIsCompiling(true);
    setShowOutput(false);
    setStages(compilerStages.map((s) => ({ ...s, status: "pending" as StageStatus })));

    for (let i = 0; i < compilerStages.length; i++) {
      setStages((prev) =>
        prev.map((s, idx) =>
          idx === i ? { ...s, status: "running" } : s
        )
      );
      await delay(400);
      setStages((prev) =>
        prev.map((s, idx) =>
          idx === i ? { ...s, status: "completed" } : s
        )
      );
      await delay(200);
    }

    setIsCompiling(false);
    setShowOutput(true);
  };

  const reset = () => {
    setStages(compilerStages.map((s) => ({ ...s, status: "pending" as StageStatus })));
    setShowOutput(false);
    setIsCompiling(false);
  };

  const sourceCode = `profile Satvik {
  name: "Satvik Upadhyaya"

  focus:
    "Compiler Engineering"

  languages: [
    Rust,
    C++
  ]

  projects: [
    MetaCall,
    Rust-HMR
  ]
}`;

  return (
    <div className="h-full flex flex-col bg-ide-bg">
      {/* Toolbar */}
      <div className="h-10 bg-ide-panel border-b border-ide-border flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <span className="text-sm text-ide-text font-medium">main.satvik</span>
          <span className="text-xs text-ide-muted">SatvikLang</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={reset}
            className="flex items-center gap-1.5 px-3 py-1 text-xs bg-ide-panel hover:bg-ide-hover border border-ide-border rounded transition-colors"
          >
            <RotateCcw size={12} />
            Reset
          </button>
          <button
            onClick={runCompilation}
            disabled={isCompiling}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1 text-xs rounded transition-colors",
              isCompiling
                ? "bg-ide-accent/50 text-white cursor-not-allowed"
                : "bg-ide-accent hover:bg-ide-accent/80 text-white"
            )}
          >
            <Play size={12} />
            {isCompiling ? "Compiling..." : "Compile & Run"}
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Source Code */}
        <div className="flex-1 flex">
          <div className="w-12 bg-ide-bg border-r border-ide-border shrink-0">
            <div className="py-2 text-right pr-3 text-xs text-ide-muted select-none">
              {sourceCode.split("\n").map((_, i) => (
                <div key={i} className="leading-6">
                  {i + 1}
                </div>
              ))}
            </div>
          </div>
          <div className="flex-1 overflow-auto">
<pre className="py-2 px-4 text-sm leading-6 font-mono text-ide-text">
  <code>
    <span className="text-ide-keyword">profile</span>{" "}
    <span className="text-ide-function">Satvik</span>{" "}
    {"{"}
    {"\n"}
    {"  "}
    <span className="text-ide-variable">name</span>:{" "}
    <span className="text-ide-string">"Satvik Upadhyaya"</span>
    {"\n\n"}

    {"  "}
    <span className="text-ide-keyword">focus</span>:
    {"\n"}
    {"    "}
    <span className="text-ide-string">
      "Compiler Engineering"
    </span>
    {"\n\n"}

    {"  "}
    <span className="text-ide-keyword">languages</span>: [
    {"\n"}
    {"    "}
    <span className="text-ide-type">Rust</span>,
    {"\n"}
    {"    "}
    <span className="text-ide-type">C++</span>
    {"\n"}
    {"  "}]

    {"\n\n"}

    {"  "}
    <span className="text-ide-keyword">projects</span>: [
    {"\n"}
    {"    "}
    <span className="text-ide-type">MetaCall</span>,
    {"\n"}
    {"    "}
    <span className="text-ide-type">Rust-HMR</span>
    {"\n"}
    {"  "}]

    {"\n"}
    {"}"}
  </code>
</pre>
          </div>
        </div>

        {/* Compilation Panel */}
        <div className="w-80 bg-ide-panel border-l border-ide-border flex flex-col">
          <div className="h-10 border-b border-ide-border flex items-center px-4">
            <span className="text-xs font-bold text-ide-muted uppercase tracking-wider">
              Compilation
            </span>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <div className="space-y-3">
              {stages.map((stage, index) => (
                <motion.div
                  key={stage.name}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={cn(
                    "flex items-start gap-3 p-2 rounded transition-colors",
                    stage.status === "running" && "bg-ide-active",
                    stage.status === "completed" && "bg-ide-active/50"
                  )}
                >
                  <div className="mt-0.5">
                    {stage.status === "completed" && (
                      <Check size={14} className="text-ide-terminal-green" />
                    )}
                    {stage.status === "running" && (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                      >
                        <Circle size={14} className="text-ide-accent" />
                      </motion.div>
                    )}
                    {stage.status === "pending" && (
                      <Circle size={14} className="text-ide-border" />
                    )}
                  </div>
                  <div className="flex-1 overflow-auto">
                    <div className="text-xs text-ide-text">{stage.name}</div>
                    <AnimatePresence>
                      {stage.status === "completed" && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="text-[10px] text-ide-muted mt-0.5"
                        >
                          {stage.output}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              ))}
            </div>

            <AnimatePresence>
              {showOutput && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 p-3 bg-ide-bg border border-ide-border rounded"
                >
                  <div className="text-xs font-bold text-ide-terminal-green mb-2 flex items-center gap-1">
                    <Check size={12} />
                    Execution Complete
                  </div>
                  <div className="text-xs text-ide-text space-y-1">
                    <div className="flex items-center gap-2">
                      <ArrowRight size={10} className="text-ide-accent" />
                      <span>Name: Satvik Upadhyaya</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ArrowRight size={10} className="text-ide-accent" />
                      <span>Focus: Compiler Engineering</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ArrowRight size={10} className="text-ide-accent" />
                      <span>Status: Active contributor</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ArrowRight size={10} className="text-ide-accent" />
                      <span>GSoC 2026 @ MetaCall</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
