"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronRight,
  ChevronDown,
  FileCode,
  Folder,
  FolderOpen,
  FileText,
  Settings,
  Search,
  GitBranch,
  Bug,
  Code2,
} from "lucide-react";
import { FileNode } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SidebarProps {
  files: FileNode[];
  activeFile: string | null;
  onFileSelect: (file: FileNode) => void;
  onToggleFolder: (id: string) => void;
}

const fileIcons: Record<string, React.ReactNode> = {
  rs: <FileCode size={14} className="text-ide-string" />,
  ts: <FileCode size={14} className="text-ide-keyword" />,
  satvik: <FileCode size={14} className="text-ide-type" />,
  md: <FileText size={14} className="text-ide-accent" />,
  txt: <FileText size={14} className="text-ide-muted" />,
  default: <FileCode size={14} className="text-ide-muted" />,
};

function getFileIcon(filename: string) {
  const ext = filename.split(".").pop() || "";
  return fileIcons[ext] || fileIcons.default;
}

function FileTreeNode({
  node,
  depth,
  activeFile,
  onFileSelect,
  onToggleFolder,
}: {
  node: FileNode;
  depth: number;
  activeFile: string | null;
  onFileSelect: (file: FileNode) => void;
  onToggleFolder: (id: string) => void;
}) {
  const isActive = activeFile === node.id;

  if (node.type === "folder") {
    return (
      <div>
        <motion.button
          whileHover={{ backgroundColor: "rgba(42, 45, 46, 1)" }}
          onClick={() => onToggleFolder(node.id)}
          className={cn(
            "w-full flex items-center gap-1 py-0.5 pr-2 text-sm text-ide-text hover:bg-ide-hover transition-colors",
            isActive && "bg-ide-active"
          )}
          style={{ paddingLeft: `${depth * 12 + 8}px` }}
        >
          {node.isOpen ? (
            <ChevronDown size={14} className="text-ide-muted shrink-0" />
          ) : (
            <ChevronRight size={14} className="text-ide-muted shrink-0" />
          )}
          {node.isOpen ? (
            <FolderOpen size={14} className="text-ide-accent shrink-0" />
          ) : (
            <Folder size={14} className="text-ide-accent shrink-0" />
          )}
          <span className="truncate">{node.name}</span>
        </motion.button>

        <AnimatePresence>
          {node.isOpen && node.children && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {node.children.map((child) => (
                <FileTreeNode
                  key={child.id}
                  node={child}
                  depth={depth + 1}
                  activeFile={activeFile}
                  onFileSelect={onFileSelect}
                  onToggleFolder={onToggleFolder}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <motion.button
      whileHover={{ backgroundColor: "rgba(55, 55, 61, 1)" }}
      onClick={() => onFileSelect(node)}
      className={cn(
        "w-full flex items-center gap-1.5 py-0.5 pr-2 text-sm text-ide-text hover:bg-ide-hover transition-colors",
        isActive && "bg-ide-active"
      )}
      style={{ paddingLeft: `${depth * 12 + 26}px` }}
    >
      {getFileIcon(node.name)}
      <span className={cn("truncate", isActive && "text-white")}>
        {node.name}
      </span>
    </motion.button>
  );
}

export default function Sidebar({
  files,
  activeFile,
  onFileSelect,
  onToggleFolder,
}: SidebarProps) {
  const [activeView, setActiveView] = useState<"explorer" | "search" | "git" | "debug">("explorer");

  const views = [
    { id: "explorer" as const, icon: <FileCode size={20} />, label: "Explorer" },
    { id: "search" as const, icon: <Search size={20} />, label: "Search" },
    { id: "git" as const, icon: <GitBranch size={20} />, label: "Source Control" },
    { id: "debug" as const, icon: <Bug size={20} />, label: "Run and Debug" },
  ];

  return (
    <div className="flex h-full">
      {/* Activity Bar */}
      <div className="w-12 bg-ide-sidebar border-r border-ide-border flex flex-col items-center py-2 gap-1">
        {views.map((view) => (
          <button
            key={view.id}
            onClick={() => setActiveView(view.id)}
            className={cn(
              "p-2 rounded transition-colors relative",
              activeView === view.id
                ? "text-white"
                : "text-ide-muted hover:text-ide-text"
            )}
            title={view.label}
          >
            {view.icon}
            {activeView === view.id && (
              <motion.div
                layoutId="activeView"
                className="absolute left-0 top-1 bottom-1 w-0.5 bg-white rounded-r"
              />
            )}
          </button>
        ))}

        <div className="flex-1" />

        <button className="p-2 text-ide-muted hover:text-ide-text transition-colors">
          <Code2 size={20} />
        </button>
        <button className="p-2 text-ide-muted hover:text-ide-text transition-colors">
          <Settings size={20} />
        </button>
      </div>

      {/* Sidebar Panel */}
      <div className="w-64 bg-ide-panel border-r border-ide-border flex flex-col">
        <div className="h-9 px-3 flex items-center justify-between border-b border-ide-border">
          <span className="text-xs font-bold uppercase tracking-wider text-ide-muted">
            {views.find((v) => v.id === activeView)?.label}
          </span>
        </div>

        {activeView === "explorer" && (
          <div className="flex-1 overflow-y-auto py-1">
            <div className="px-3 py-1 text-xs text-ide-muted uppercase tracking-wider font-bold">
              Opened Folder
            </div>
            <div className="px-3 py-0.5 text-sm text-ide-text font-medium">
              satvik-portfolio
            </div>
            <div className="mt-1">
              {files.map((file) => (
                <FileTreeNode
                  key={file.id}
                  node={file}
                  depth={0}
                  activeFile={activeFile}
                  onFileSelect={onFileSelect}
                  onToggleFolder={onToggleFolder}
                />
              ))}
            </div>
          </div>
        )}

        {activeView === "search" && (
          <div className="flex-1 p-3">
            <div className="flex items-center gap-2 bg-ide-bg border border-ide-border rounded px-2 py-1">
              <Search size={14} className="text-ide-muted" />
              <input
                type="text"
                placeholder="Search across files..."
                className="bg-transparent text-sm text-ide-text placeholder:text-ide-muted outline-none w-full"
              />
            </div>
            <div className="mt-4 text-xs text-ide-muted">
              No search results yet. Type to search.
            </div>
          </div>
        )}

        {activeView === "git" && (
          <div className="flex-1 p-3">
            <div className="text-xs text-ide-muted mb-2">Source Control</div>
            <div className="text-sm text-ide-text">
              <div className="flex items-center gap-2 py-1">
                <GitBranch size={14} />
                <span>main</span>
              </div>
              <div className="text-ide-muted mt-2">
                No changes to commit
              </div>
            </div>
          </div>
        )}

        {activeView === "debug" && (
          <div className="flex-1 p-3">
            <div className="text-xs text-ide-muted mb-2">Run and Debug</div>
            <div className="text-sm text-ide-text">
              <div className="py-1 text-ide-muted">
                No active debugging session
              </div>
              <button className="mt-2 ide-button text-xs">
                Start Debugging
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
