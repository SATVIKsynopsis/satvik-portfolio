"use client";

import { motion } from "framer-motion";
import { User, Code } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export default function HumanViewToggle() {
  const pathname = usePathname();
  const isHumanMode = pathname === "/human-mode";

  return (
    <Link href={isHumanMode ? "/" : "/human-mode"}>
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className={cn(
          "flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded transition-colors",
          isHumanMode
            ? "bg-ide-accent text-white"
            : "bg-ide-active text-ide-text hover:bg-ide-hover border border-ide-border"
        )}
      >
        {isHumanMode ? (
          <>
            <Code size={14} />
            <span>IDE Mode</span>
          </>
        ) : (
          <>
            <User size={14} />
            <span>Human View</span>
          </>
        )}
      </motion.button>
    </Link>
  );
}
