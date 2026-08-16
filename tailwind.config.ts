import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ide: {
          bg: "#1e1e1e",
          sidebar: "#252526",
          panel: "#2d2d30",
          border: "#3e3e42",
          active: "#37373d",
          hover: "#2a2d2e",
          text: "#d4d4d4",
          muted: "#858585",
          accent: "#007acc",
          keyword: "#569cd6",
          string: "#ce9178",
          function: "#dcdcaa",
          comment: "#6a9955",
          type: "#4ec9b0",
          number: "#b5cea8",
          operator: "#d4d4d4",
          variable: "#9cdcfe",
          terminal: {
            bg: "#1e1e1e",
            green: "#4ec9b0",
            yellow: "#dcdcaa",
            red: "#f44747",
            blue: "#569cd6",
          }
        }
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"Fira Code"', '"Cascadia Code"', 'monospace'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      animation: {
        "cursor-blink": "blink 1s step-end infinite",
        "slide-up": "slideUp 0.3s ease-out",
        "fade-in": "fadeIn 0.2s ease-out",
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "typing": "typing 0.05s steps(1, end)",
      },
      keyframes: {
        blink: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0" },
        },
        slideUp: {
          "0%": { transform: "translateY(10px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
