"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PanelLeft, PanelRight, Maximize2, LayoutGrid } from "lucide-react";
import TopBar from "./TopBar";
import Sidebar from "./Sidebar";
import Editor from "./Editor";
import Terminal from "./Terminal";
import CompilerPipeline from "@/components/compiler/CompilerPipeline";
import SatvikLangEditor from "@/components/satvik-lang/SatvikLangEditor";
import HumanViewToggle from "./HumanViewToggle";
import { FileNode } from "@/lib/types";
import { fileTree } from "@/lib/data";
import { cn } from "@/lib/utils";

type ViewMode = "editor" | "pipeline" | "satviklang";

export default function Workspace() {
  const [files, setFiles] = useState<FileNode[]>(fileTree);
  const [openFiles, setOpenFiles] = useState<FileNode[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("editor");
  const [sidebarVisible, setSidebarVisible] = useState(true);

  const findFileById = useCallback((nodes: FileNode[], id: string): FileNode | null => {
    for (const node of nodes) {
      if (node.id === id) return node;
      if (node.children) {
        const found = findFileById(node.children, id);
        if (found) return found;
      }
    }
    return null;
  }, []);

  const handleFileSelect = useCallback(
    (file: FileNode) => {
      if (file.type === "folder") return;

      setViewMode("editor");

      if (!openFiles.find((f) => f.id === file.id)) {
        setOpenFiles((prev) => [...prev, file]);
      }
      setActiveFileId(file.id);
    },
    [openFiles]
  );

  const handleFileClose = useCallback(
    (id: string) => {
      setOpenFiles((prev) => {
        const newFiles = prev.filter((f) => f.id !== id);
        if (activeFileId === id) {
          setActiveFileId(newFiles.length > 0 ? newFiles[newFiles.length - 1].id : null);
        }
        return newFiles;
      });
    },
    [activeFileId]
  );

  const handleToggleFolder = useCallback((id: string) => {
    setFiles((prev) => {
      const toggle = (nodes: FileNode[]): FileNode[] => {
        return nodes.map((node) => {
          if (node.id === id) {
            return { ...node, isOpen: !node.isOpen };
          }
          if (node.children) {
            return { ...node, children: toggle(node.children) };
          }
          return node;
        });
      };
      return toggle(prev);
    });
  }, []);

  return (
    <div className="h-screen flex flex-col bg-ide-bg">
      <TopBar />

      <div className="flex-1 flex overflow-hidden">
        {sidebarVisible && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: "auto", opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Sidebar
              files={files}
              activeFile={activeFileId}
              onFileSelect={handleFileSelect}
              onToggleFolder={handleToggleFolder}
            />
          </motion.div>
        )}

        <div className="flex-1 flex flex-col min-w-0">
          {/* View Switcher */}
          <div className="h-9 bg-ide-panel border-b border-ide-border flex items-center justify-between px-3">
            <div className="flex items-center gap-1">
              <button
                onClick={() => setSidebarVisible(!sidebarVisible)}
                className={cn(
                  "p-1.5 rounded transition-colors",
                  sidebarVisible ? "text-white" : "text-ide-muted hover:text-ide-text"
                )}
                title="Toggle Sidebar"
              >
                <PanelLeft size={14} />
              </button>

              <div className="w-px h-4 bg-ide-border mx-1" />

              <button
                onClick={() => setViewMode("editor")}
                className={cn(
                  "px-3 py-1 text-xs rounded transition-colors",
                  viewMode === "editor"
                    ? "bg-ide-active text-white"
                    : "text-ide-muted hover:text-ide-text"
                )}
              >
                <span className="flex items-center gap-1.5">
                  <LayoutGrid size={12} />
                  Editor
                </span>
              </button>

              <button
                onClick={() => setViewMode("pipeline")}
                className={cn(
                  "px-3 py-1 text-xs rounded transition-colors",
                  viewMode === "pipeline"
                    ? "bg-ide-active text-white"
                    : "text-ide-muted hover:text-ide-text"
                )}
              >
                <span className="flex items-center gap-1.5">
                  <Maximize2 size={12} />
                  Pipeline
                </span>
              </button>

              <button
                onClick={() => setViewMode("satviklang")}
                className={cn(
                  "px-3 py-1 text-xs rounded transition-colors",
                  viewMode === "satviklang"
                    ? "bg-ide-active text-white"
                    : "text-ide-muted hover:text-ide-text"
                )}
              >
                <span className="flex items-center gap-1.5">
                  <PanelRight size={12} />
                  SatvikLang
                </span>
              </button>
            </div>

            <HumanViewToggle />
          </div>

          {/* Main Content */}
          <div className="flex-1 overflow-auto">
            <AnimatePresence mode="wait">
              {viewMode === "editor" && (
                <motion.div
                  key="editor"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="h-full"
                >
                  <Editor
                    openFiles={openFiles}
                    activeFileId={activeFileId}
                    onFileClose={handleFileClose}
                    onFileSelect={setActiveFileId}
                  />
                </motion.div>
              )}

              {viewMode === "pipeline" && (
                <motion.div
                  key="pipeline"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="h-full"
                >
                  <CompilerPipeline />
                </motion.div>
              )}

              {viewMode === "satviklang" && (
                <motion.div
                  key="satviklang"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="h-full"
                >
                  <SatvikLangEditor />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Terminal />
        </div>
      </div>
    </div>
  );
}
