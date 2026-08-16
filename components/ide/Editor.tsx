"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, FileCode } from "lucide-react";
import { FileNode } from "@/lib/types";
import { syntaxHighlight } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface EditorProps {
  openFiles: FileNode[];
  activeFileId: string | null;
  onFileClose: (id: string) => void;
  onFileSelect: (id: string) => void;
}

export default function Editor({
  openFiles,
  activeFileId,
  onFileClose,
  onFileSelect,
}: EditorProps) {
  const activeFile = openFiles.find((f) => f.id === activeFileId);
  const [lineNumbers, setLineNumbers] = useState<number[]>([]);

  useEffect(() => {
    if (activeFile?.content) {
      const lines = activeFile.content.split("\n").length;
      setLineNumbers(Array.from({ length: lines }, (_, i) => i + 1));
    }
  }, [activeFile]);

  if (openFiles.length === 0) {
    return (
      <div className="flex-1 bg-ide-bg flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <FileCode size={48} className="text-ide-border mx-auto mb-4" />
          <p className="text-ide-muted text-sm">
            Select a file from the explorer to view its contents
          </p>
          <div className="mt-6 text-xs text-ide-muted space-y-1">
            <div className="flex items-center justify-center gap-2">
              <kbd className="px-1.5 py-0.5 bg-ide-panel border border-ide-border rounded text-ide-text">
                Ctrl
              </kbd>
              <span>+</span>
              <kbd className="px-1.5 py-0.5 bg-ide-panel border border-ide-border rounded text-ide-text">
                P
              </kbd>
              <span>Quick Open</span>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-ide-bg min-w-0">
      {/* Tabs */}
      <div className="flex bg-ide-panel border-b border-ide-border overflow-x-auto">
        {openFiles.map((file) => (
          <motion.div
            key={file.id}
            layout
            onClick={() => onFileSelect(file.id)}
            className={cn(
              "ide-tab shrink-0",
              activeFileId === file.id && "active"
            )}
          >
            <FileCode size={14} className="text-ide-muted" />
            <span className={cn(
              "truncate max-w-[120px]",
              activeFileId === file.id && "text-white"
            )}>
              {file.name}
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onFileClose(file.id);
              }}
              className="ml-1 p-0.5 hover:bg-ide-border rounded opacity-0 group-hover:opacity-100 hover:opacity-100 transition-opacity"
            >
              <X size={12} />
            </button>
          </motion.div>
        ))}
      </div>

      {/* Editor Content */}
      <AnimatePresence mode="wait">
        {activeFile && (
          <motion.div
            key={activeFile.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="flex-1 flex overflow-hidden"
          >
            {/* Line Numbers */}
            <div className="w-12 bg-ide-bg border-r border-ide-border shrink-0 overflow-hidden">
              <div className="py-2 text-right pr-3 text-xs text-ide-muted select-none">
                {lineNumbers.map((num) => (
                  <div key={num} className="leading-6">
                    {num}
                  </div>
                ))}
              </div>
            </div>

            {/* Code Content */}
            <div className="flex-1 overflow-auto">
              <div className="py-2 px-4 text-sm leading-6">
                <pre className="font-mono">
                  <code
                    dangerouslySetInnerHTML={{
                      __html: syntaxHighlight(
                        activeFile.content || "",
                        activeFile.language || "text"
                      ),
                    }}
                  />
                </pre>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
