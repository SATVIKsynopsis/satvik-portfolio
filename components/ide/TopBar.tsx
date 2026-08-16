"use client";

import { GitBranch, Settings, Minus, Square, X, Play, Bug } from "lucide-react";
import { motion } from "framer-motion";

export default function TopBar() {
  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="h-9 bg-ide-sidebar border-b border-ide-border flex items-center justify-between px-3 select-none"
    >
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-sm bg-ide-accent flex items-center justify-center">
            <span className="text-white text-[10px] font-bold">S</span>
          </div>
          <span className="text-sm font-medium text-ide-text">
            Satvik Compiler Lab
          </span>
          <span className="text-xs text-ide-muted ml-1">v1.0.0</span>
        </div>

        <nav className="hidden md:flex items-center gap-1 text-xs text-ide-muted">
          <button className="px-2 py-0.5 hover:bg-ide-hover rounded transition-colors">
            File
          </button>
          <button className="px-2 py-0.5 hover:bg-ide-hover rounded transition-colors">
            Edit
          </button>
          <button className="px-2 py-0.5 hover:bg-ide-hover rounded transition-colors">
            View
          </button>
          <button className="px-2 py-0.5 hover:bg-ide-hover rounded transition-colors">
            Run
          </button>
          <button className="px-2 py-0.5 hover:bg-ide-hover rounded transition-colors">
            Terminal
          </button>
          <button className="px-2 py-0.5 hover:bg-ide-hover rounded transition-colors">
            Help
          </button>
        </nav>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs text-ide-muted">
          <GitBranch size={12} />
          <span>main</span>
        </div>

        <div className="flex items-center gap-1">
          <button className="p-1 hover:bg-ide-hover rounded transition-colors text-ide-muted">
            <Play size={14} />
          </button>
          <button className="p-1 hover:bg-ide-hover rounded transition-colors text-ide-muted">
            <Bug size={14} />
          </button>
          <button className="p-1 hover:bg-ide-hover rounded transition-colors text-ide-muted">
            <Settings size={14} />
          </button>
        </div>

        <div className="flex items-center">
          <button className="p-1.5 hover:bg-ide-hover rounded transition-colors text-ide-muted">
            <Minus size={12} />
          </button>
          <button className="p-1.5 hover:bg-ide-hover rounded transition-colors text-ide-muted">
            <Square size={12} />
          </button>
          <button className="p-1.5 hover:bg-red-600 hover:text-white rounded transition-colors text-ide-muted">
            <X size={12} />
          </button>
        </div>
      </div>
    </motion.header>
  );
}
