"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactFlow, {
  Node,
  Edge,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  Panel,
} from "reactflow";
import "reactflow/dist/style.css";
import { pipelineNodes } from "@/lib/data";
import { PipelineNode as PipelineNodeType } from "@/lib/types";
import { X, Info } from "lucide-react";

const initialNodes: Node[] = [
  { id: "source", position: { x: 250, y: 0 }, data: { label: "Source" }, style: { background: "#2d2d30", color: "#d4d4d4", border: "1px solid #3e3e42", borderRadius: "6px", padding: "10px 20px", fontSize: "14px", fontFamily: "JetBrains Mono, monospace" } },
  { id: "lexer", position: { x: 250, y: 80 }, data: { label: "Lexer" }, style: { background: "#2d2d30", color: "#d4d4d4", border: "1px solid #3e3e42", borderRadius: "6px", padding: "10px 20px", fontSize: "14px", fontFamily: "JetBrains Mono, monospace" } },
  { id: "parser", position: { x: 250, y: 160 }, data: { label: "Parser" }, style: { background: "#2d2d30", color: "#d4d4d4", border: "1px solid #3e3e42", borderRadius: "6px", padding: "10px 20px", fontSize: "14px", fontFamily: "JetBrains Mono, monospace" } },
  { id: "ast", position: { x: 250, y: 240 }, data: { label: "AST" }, style: { background: "#2d2d30", color: "#d4d4d4", border: "1px solid #3e3e42", borderRadius: "6px", padding: "10px 20px", fontSize: "14px", fontFamily: "JetBrains Mono, monospace" } },
  { id: "hir", position: { x: 250, y: 320 }, data: { label: "HIR" }, style: { background: "#2d2d30", color: "#4ec9b0", border: "1px solid #4ec9b0", borderRadius: "6px", padding: "10px 20px", fontSize: "14px", fontFamily: "JetBrains Mono, monospace", boxShadow: "0 0 10px rgba(78, 201, 176, 0.2)" } },
  { id: "mir", position: { x: 250, y: 400 }, data: { label: "MIR" }, style: { background: "#2d2d30", color: "#569cd6", border: "1px solid #569cd6", borderRadius: "6px", padding: "10px 20px", fontSize: "14px", fontFamily: "JetBrains Mono, monospace", boxShadow: "0 0 10px rgba(86, 156, 214, 0.2)" } },
  { id: "llvm-ir", position: { x: 250, y: 480 }, data: { label: "LLVM IR" }, style: { background: "#2d2d30", color: "#dcdcaa", border: "1px solid #dcdcaa", borderRadius: "6px", padding: "10px 20px", fontSize: "14px", fontFamily: "JetBrains Mono, monospace" } },
  { id: "output", position: { x: 250, y: 560 }, data: { label: "Output" }, style: { background: "#2d2d30", color: "#ce9178", border: "1px solid #ce9178", borderRadius: "6px", padding: "10px 20px", fontSize: "14px", fontFamily: "JetBrains Mono, monospace" } },
];

const initialEdges: Edge[] = [
  { id: "e1", source: "source", target: "lexer", animated: true, style: { stroke: "#858585", strokeWidth: 2 } },
  { id: "e2", source: "lexer", target: "parser", animated: true, style: { stroke: "#858585", strokeWidth: 2 } },
  { id: "e3", source: "parser", target: "ast", animated: true, style: { stroke: "#858585", strokeWidth: 2 } },
  { id: "e4", source: "ast", target: "hir", animated: true, style: { stroke: "#4ec9b0", strokeWidth: 2 } },
  { id: "e5", source: "hir", target: "mir", animated: true, style: { stroke: "#569cd6", strokeWidth: 2 } },
  { id: "e6", source: "mir", target: "llvm-ir", animated: true, style: { stroke: "#dcdcaa", strokeWidth: 2 } },
  { id: "e7", source: "llvm-ir", target: "output", animated: true, style: { stroke: "#ce9178", strokeWidth: 2 } },
];

export default function CompilerPipeline() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [selectedNode, setSelectedNode] = useState<PipelineNodeType | null>(null);

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    const nodeData = pipelineNodes.find((n) => n.id === node.id);
    if (nodeData) {
      setSelectedNode(nodeData);
    }
  }, []);

  return (
    <div className="h-full w-full bg-ide-bg relative">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        fitView
        attributionPosition="bottom-right"
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#3e3e42" gap={20} size={1} />
        <Controls style={{ background: "#2d2d30", color: "#d4d4d4" }} />
        <Panel position="top-left" className="bg-ide-panel border border-ide-border rounded p-3 m-2">
          <h3 className="text-sm font-bold text-ide-text mb-1">Compiler Pipeline</h3>
          <p className="text-xs text-ide-muted">Click any node to inspect</p>
        </Panel>
      </ReactFlow>

      <AnimatePresence>
        {selectedNode && (
          <motion.div
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            transition={{ type: "spring", damping: 25 }}
            className="absolute right-4 top-4 bottom-4 w-80 bg-ide-panel border border-ide-border rounded-lg shadow-2xl z-10 overflow-hidden flex flex-col"
          >
            <div className="h-10 bg-ide-sidebar border-b border-ide-border flex items-center justify-between px-4">
              <div className="flex items-center gap-2">
                <Info size={14} className="text-ide-accent" />
                <span className="text-sm font-medium text-ide-text">
                  {selectedNode.label}
                </span>
              </div>
              <button
                onClick={() => setSelectedNode(null)}
                className="p-1 hover:bg-ide-hover rounded transition-colors"
              >
                <X size={14} className="text-ide-muted" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <p className="text-sm text-ide-text mb-4">
                {selectedNode.description}
              </p>
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-ide-muted uppercase tracking-wider">
                  Details
                </h4>
                {selectedNode.details.map((detail, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="flex items-start gap-2 text-sm text-ide-text"
                  >
                    <span className="text-ide-accent mt-1">•</span>
                    <span>{detail}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
