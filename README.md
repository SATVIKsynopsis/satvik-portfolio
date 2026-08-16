# Satvik Compiler Lab

A highly unique personal portfolio website designed as an interactive Compiler Engineer's Development Environment.

## Overview

This portfolio combines the aesthetics of VS Code, Compiler Explorer, and modern developer tools to create an immersive experience that showcases compiler engineering expertise.

## Features

### Interactive IDE Workspace
- **File Explorer**: Navigate through projects, research, and notes like a real IDE
- **Editor**: Syntax-highlighted code viewer with line numbers
- **Terminal**: Functional terminal with compiler-themed commands
- **View Switcher**: Toggle between Editor, Compiler Pipeline, and SatvikLang views

### Compiler Pipeline Visualization
- Interactive React Flow graph showing the full compiler pipeline
- Clickable nodes (Source → Lexer → Parser → AST → HIR → MIR → LLVM IR → Output)
- Detailed information panel for each compilation stage

### SatvikLang
- Fake compiler language demonstrating the portfolio owner's profile
- Animated compilation stages with real-time status updates
- Simulated execution output

### Terminal Commands
- `describe satvik` — Display profile with compiler pipeline animation
- `show projects` — List all projects
- `inspect <project>` — Show detailed project information
- `compile journey` — Run through compilation stages
- `run satviklang` — Execute SatvikLang profile
- `help` — Show all available commands

### Human View Mode
- Clean, recruiter-friendly layout
- Standard portfolio sections: About, Experience, Projects, Skills, Contact
- Easy toggle between IDE and Human View

## Tech Stack

- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Framer Motion** — Animations
- **React Flow** — Pipeline visualization
- **Lucide React** — Icons

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
```

## Project Structure

```
app/
├── page.tsx              # Main IDE workspace
├── human-mode/page.tsx   # Human-readable portfolio
├── layout.tsx            # Root layout
└── globals.css           # Global styles

components/
├── ide/
│   ├── Workspace.tsx     # Main workspace orchestrator
│   ├── TopBar.tsx        # IDE title bar
│   ├── Sidebar.tsx       # File explorer & activity bar
│   ├── Editor.tsx        # Code editor with tabs
│   ├── Terminal.tsx      # Interactive terminal
│   └── HumanViewToggle.tsx
├── compiler/
│   └── CompilerPipeline.tsx  # React Flow pipeline
└── satvik-lang/
    └── SatvikLangEditor.tsx  # SatvikLang IDE

lib/
├── types.ts              # TypeScript types
├── data.ts               # Mock data
└── utils.ts              # Utilities
```

## Design Philosophy

The portfolio avoids generic startup landing page aesthetics in favor of:
- Dark IDE theme with professional developer-tool aesthetic
- Subtle, purposeful animations
- Monospace typography
- Clean spacing and realistic editor panels
- Functional interactivity that demonstrates technical competence

## License

MIT
