export interface FileNode {
  id: string;
  name: string;
  type: "file" | "folder";
  language?: string;
  content?: string;
  children?: FileNode[];
  isOpen?: boolean;
}

export interface Project {
  id: string;
  name: string;
  fileName: string;
  type: string;
  technologies: string[];
  description: string;
  highlights: string[];
  code: string;
}

export interface TerminalCommand {
  command: string;
  description: string;
  handler: () => TerminalOutput[];
}

export interface TerminalOutput {
  type: "input" | "output" | "error" | "success" | "info";
  content: string;
  delay?: number;
}

export interface PipelineNode {
  id: string;
  label: string;
  description: string;
  details: string[];
}

export interface CompilerStage {
  name: string;
  status: "pending" | "running" | "completed" | "error";
  output?: string;
}

export interface SatvikLangProfile {
  name: string;
  focus: string;
  languages: string[];
  projects: string[];
  interests: string[];
}
