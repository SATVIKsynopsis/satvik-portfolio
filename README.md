# Satvik Upadhyaya - Portfolio

Minimal single-page portfolio: white/near-black + one red accent, Open Sans, light/dark theme.

**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind CSS. No other runtime deps.

## Editing content

Everything lives in `lib/portfolio.ts`. Fields marked `// TODO` are intentionally blank:

- `profile.avatar` — drop images in `/public` (e.g. `/avatar.webp`); until then an "SU." monogram is shown
- `profile.resumeUrl` — adds Résumé buttons in the hero and contact row
- `socials.medium` — blog link
- `organizations[].logo` — optional logo images for the hero strip (text wordmarks otherwise)
- dates for experience / open source, GitHub + live links for projects, PR links
- `writing` — the Writing section and nav link appear automatically once you add an article

Empty values are hidden, never rendered as broken links.

## Run

```bash
npm install
npm run dev     # http://localhost:3000
npm run build
```

## Structure

```
app/          layout (fonts, theme boot script, metadata), page, globals.css (tokens + animations)
components/   Header, Hero, Experience (bento), ListSection (open source / writing),
              Projects, Skills, Connect, Section, Reveal, icons
lib/          portfolio.ts (content), utils.ts
```
