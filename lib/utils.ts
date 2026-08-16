import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function generateLineNumbers(count: number): number[] {
  return Array.from({ length: count }, (_, i) => i + 1);
}

export function syntaxHighlight(code: string, language: string): string {
  // Simple syntax highlighting simulation
  let highlighted = code
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  if (language === "rust" || language === "rs") {
    highlighted = highlighted
      .replace(/(fn|let|mut|pub|use|mod|struct|enum|impl|trait|where|match|if|else|return|async|await|const|static|type|use|crate|self|super)/g, '<span class="text-ide-keyword">$1</span>')
      .replace(/(String|Vec|Option|Result|i32|u32|f64|bool|char|str)/g, '<span class="text-ide-type">$1</span>')
      .replace(/"([^"]*)"/g, '<span class="text-ide-string">"$1"</span>')
      .replace(/\/\/.*$/gm, '<span class="text-ide-comment">$&</span>')
      .replace(/(\d+)/g, '<span class="text-ide-number">$1</span>');
  } else if (language === "typescript" || language === "ts") {
    highlighted = highlighted
      .replace(/(const|let|var|function|return|if|else|for|while|import|export|from|class|interface|type|extends|implements|async|await|new|this)/g, '<span class="text-ide-keyword">$1</span>')
      .replace(/(string|number|boolean|any|void|null|undefined|Promise|Array|Record)/g, '<span class="text-ide-type">$1</span>')
      .replace(/"([^"]*)"/g, '<span class="text-ide-string">"$1"</span>')
      .replace(/\/\/.*$/gm, '<span class="text-ide-comment">$&</span>')
      .replace(/(\d+)/g, '<span class="text-ide-number">$1</span>');
  } else if (language === "satvik") {
    highlighted = highlighted
      .replace(/(profile|focus|languages|projects|interests|skills|experience)/g, '<span class="text-ide-keyword">$1</span>')
      .replace(/"([^"]*)"/g, '<span class="text-ide-string">"$1"</span>')
      .replace(/(\d+)/g, '<span class="text-ide-number">$1</span>');
  }

  return highlighted;
}
