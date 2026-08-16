"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Terminal as TerminalIcon, Trash2, ChevronUp, ChevronDown } from "lucide-react";
import { TerminalOutput } from "@/lib/types";
import { terminalCommands, projects, compilerStages } from "@/lib/data";
import { cn, delay } from "@/lib/utils";

export default function Terminal() {
  const [isOpen, setIsOpen] = useState(true);
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<TerminalOutput[]>([
    {
      type: "info",
      content: "Satvik Compiler Lab Terminal v1.0.0",
    },
    {
      type: "info",
      content: "Type 'help' for available commands",
    },
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const terminalRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = useCallback(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [history, scrollToBottom]);

  const processCommand = async (cmd: string) => {
    const trimmed = cmd.trim().toLowerCase();

    setHistory((prev) => [
      ...prev,
      { type: "input", content: `satvik@compiler-lab:~$ ${cmd}` },
    ]);

    setIsProcessing(true);

    // Simulate processing delay
    await delay(300);

    const outputs: TerminalOutput[] = [];

    switch (trimmed) {
      case "help":
        outputs.push(
          { type: "info", content: "Available commands:" },
          ...terminalCommands.map(
            (cmd) => ({
              type: "output" as const,
              content: `  ${cmd.command.padEnd(20)} - ${cmd.description}`,
            })
          )
        );
        break;

      case "describe satvik":
        outputs.push(
          { type: "info", content: "satvik compiler v0.1" },
          { type: "output", content: "" },
          { type: "output", content: "Lexing command..." },
          { type: "success", content: "✓ Tokens generated" },
          { type: "output", content: "Parsing..." },
          { type: "success", content: "✓ AST generated" },
          { type: "output", content: "Semantic analysis..." },
          { type: "success", content: "✓ Profile module resolved" },
          { type: "output", content: "Executing..." },
          { type: "output", content: "" },
          { type: "output", content: "═══════════════════════════════════════" },
          { type: "output", content: "  Satvik Upadhyaya" },
          { type: "output", content: "" },
          { type: "output", content: "  Compiler Engineering enthusiast" },
          { type: "output", content: "" },
          { type: "output", content: "  Focus:" },
          { type: "output", content: "    • Rust" },
          { type: "output", content: "    • Compilers" },
          { type: "output", content: "    • Systems" },
          { type: "output", content: "    • Open Source" },
          { type: "output", content: "═══════════════════════════════════════" }
        );
        break;

      case "show projects":
        outputs.push(
          { type: "info", content: "Projects in workspace:" },
          { type: "output", content: "" },
          ...projects.map((p, i) => ({
            type: "output" as const,
            content: `${i + 1}. ${p.name} (${p.type})`,
          })),
          { type: "output", content: "" },
          { type: "info", content: "Use 'inspect <project>' for details" }
        );
        break;

      case "inspect metacall":
        outputs.push(
          { type: "info", content: "Project: MetaCall Rust Loader" },
          { type: "output", content: "Type: Open Source Contribution" },
          { type: "output", content: "" },
          { type: "output", content: "Technologies:" },
          { type: "output", content: "  • Rust" },
          { type: "output", content: "  • rustc_private" },
          { type: "output", content: "  • HIR" },
          { type: "output", content: "  • CMake" },
          { type: "output", content: "" },
          { type: "output", content: "Description:" },
          { type: "output", content: "  Migrated Rust extraction logic toward" },
          { type: "output", content: "  modern compiler internals." },
          { type: "output", content: "" },
          { type: "output", content: "Highlights:" },
          { type: "success", content: "  ✓ Implemented custom HIR visitor" },
          { type: "success", content: "  ✓ Extracted function signatures" },
          { type: "success", content: "  ✓ Generated C-compatible FFI" },
          { type: "success", content: "  ✓ 40% overhead reduction" }
        );
        break;

      case "inspect rust-hmr":
        outputs.push(
          { type: "info", content: "Project: Rust Hot Module Replacement" },
          { type: "output", content: "Type: Research Project" },
          { type: "output", content: "" },
          { type: "output", content: "Technologies:" },
          { type: "output", content: "  • Rust" },
          { type: "output", content: "  • rustc" },
          { type: "output", content: "  • Incremental Compilation" },
          { type: "output", content: "" },
          { type: "output", content: "Description:" },
          { type: "output", content: "  Experimental HMR for Rust development." },
          { type: "output", content: "" },
          { type: "output", content: "Highlights:" },
          { type: "success", content: "  ✓ Dependency graph analyzer" },
          { type: "success", content: "  ✓ Module-level hot swapping" },
          { type: "success", content: "  ✓ 3x faster iteration cycles" }
        );
        break;

      case "inspect kiit-saathi":
        outputs.push(
          { type: "info", content: "Project: KIIT Saathi" },
          { type: "output", content: "Type: Full-Stack Application" },
          { type: "output", content: "" },
          { type: "output", content: "Technologies:" },
          { type: "output", content: "  • TypeScript" },
          { type: "output", content: "  • Next.js" },
          { type: "output", content: "  • PostgreSQL" },
          { type: "output", content: "  • Prisma" },
          { type: "output", content: "" },
          { type: "output", content: "Description:" },
          { type: "output", content: "  Student companion platform for KIIT." },
          { type: "output", content: "" },
          { type: "output", content: "Highlights:" },
          { type: "success", content: "  ✓ 99.9% uptime microservices" },
          { type: "success", content: "  ✓ Real-time notifications" },
          { type: "success", content: "  ✓ 10,000 concurrent users" }
        );
        break;

      case "compile journey":
        outputs.push(
          { type: "info", content: "Compiling Satvik's journey..." },
          { type: "output", content: "" }
        );
        for (const stage of compilerStages) {
          outputs.push({
            type: "output",
            content: `[${stage.status.toUpperCase()}] ${stage.name.padEnd(20)} ${stage.output}`,
          });
          await delay(200);
        }
        outputs.push(
          { type: "output", content: "" },
          { type: "success", content: "✓ Compilation successful!" },
          { type: "output", content: "" },
          { type: "info", content: "Binary ready: satvik-profile" },
          { type: "info", content: "Run 'run satviklang' to execute" }
        );
        break;

      case "run satviklang":
        outputs.push(
          { type: "info", content: "Running SatvikLang profile..." },
          { type: "output", content: "" },
          { type: "output", content: "Source" },
          { type: "output", content: "  ↓" },
          { type: "output", content: "Tokens" },
          { type: "output", content: "  ↓" },
          { type: "output", content: "AST" },
          { type: "output", content: "  ↓" },
          { type: "output", content: "HIR" },
          { type: "output", content: "  ↓" },
          { type: "output", content: "MIR" },
          { type: "output", content: "  ↓" },
          { type: "output", content: "LLVM IR" },
          { type: "output", content: "  ↓" },
          { type: "output", content: "Execution" },
          { type: "output", content: "" },
          { type: "success", content: "✓ Profile executed successfully!" },
          { type: "output", content: "" },
          { type: "output", content: "Output:" },
          { type: "output", content: "  Name:     Satvik Upadhyaya" },
          { type: "output", content: "  Focus:    Compiler Engineering" },
          { type: "output", content: "  Status:   Active contributor" },
          { type: "output", content: "  GSoC:     2026 @ MetaCall" }
        );
        break;

      case "clear":
        setHistory([]);
        setIsProcessing(false);
        return;

      case "":
        break;

      default:
        outputs.push({
          type: "error",
          content: `Command not found: ${trimmed}. Type 'help' for available commands.`,
        });
    }

    // Add outputs with typing effect simulation
    for (const output of outputs) {
      await delay(50);
      setHistory((prev) => [...prev, output]);
    }

    setIsProcessing(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;

    processCommand(input);
    setInput("");
  };

  const getOutputColor = (type: TerminalOutput["type"]) => {
    switch (type) {
      case "error":
        return "text-ide-terminal-red";
      case "success":
        return "text-ide-terminal-green";
      case "info":
        return "text-ide-terminal-blue";
      case "input":
        return "text-ide-terminal-yellow";
      default:
        return "text-ide-text";
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="h-8 bg-ide-panel border-t border-ide-border flex items-center px-3 gap-2 hover:bg-ide-hover transition-colors"
      >
        <TerminalIcon size={14} className="text-ide-muted" />
        <span className="text-xs text-ide-muted">Terminal</span>
      </button>
    );
  }

  return (
    <motion.div
      initial={{ height: 0 }}
      animate={{ height: isMinimized ? 32 : 240 }}
      transition={{ duration: 0.2 }}
      className="bg-ide-panel border-t border-ide-border flex flex-col"
    >
      {/* Terminal Header */}
      <div className="h-8 bg-ide-panel border-b border-ide-border flex items-center justify-between px-3 shrink-0">
        <div className="flex items-center gap-2">
          <TerminalIcon size={14} className="text-ide-muted" />
          <span className="text-xs text-ide-muted">Terminal</span>
          <span className="text-xs text-ide-muted">|</span>
          <span className="text-xs text-ide-text">satvik@compiler-lab</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setHistory([])}
            className="p-1 hover:bg-ide-hover rounded transition-colors"
            title="Clear terminal"
          >
            <Trash2 size={12} className="text-ide-muted" />
          </button>
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            className="p-1 hover:bg-ide-hover rounded transition-colors"
          >
            {isMinimized ? (
              <ChevronUp size={12} className="text-ide-muted" />
            ) : (
              <ChevronDown size={12} className="text-ide-muted" />
            )}
          </button>
          <button
            onClick={() => setIsOpen(false)}
            className="p-1 hover:bg-ide-hover rounded transition-colors"
          >
            <span className="text-xs text-ide-muted">×</span>
          </button>
        </div>
      </div>

      {/* Terminal Content */}
      {!isMinimized && (
        <div className="flex-1 flex flex-col min-h-0">
          <div
            ref={terminalRef}
            className="flex-1 overflow-y-auto p-3 font-mono text-sm"
          >
            <AnimatePresence>
              {history.map((entry, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.1 }}
                  className={cn("whitespace-pre-wrap", getOutputColor(entry.type))}
                >
                  {entry.content}
                </motion.div>
              ))}
            </AnimatePresence>
            {isProcessing && (
              <motion.div
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ repeat: Infinity, duration: 1 }}
                className="text-ide-muted"
              >
                Processing...
              </motion.div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center px-3 py-2 border-t border-ide-border"
          >
            <span className="text-ide-terminal-yellow mr-2 shrink-0">
              satvik@compiler-lab:~$
            </span>
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 bg-transparent text-ide-text outline-none font-mono text-sm"
              placeholder="Type a command..."
              autoFocus
              disabled={isProcessing}
            />
            <motion.span
              animate={{ opacity: [1, 0] }}
              transition={{ repeat: Infinity, duration: 0.8 }}
              className="w-2 h-4 bg-ide-accent ml-1"
            />
          </form>
        </div>
      )}
    </motion.div>
  );
}
