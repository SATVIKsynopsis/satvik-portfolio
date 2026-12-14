# Satvik Upadhyaya - Portfolio

Minimal single-page portfolio: white/near-black + one red accent, Open Sans, light/dark theme.

**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind CSS. The blog adds Tiptap, lowlight, KaTeX, Mermaid, `postgres` and `@vercel/blob`.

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

## Blog (`/blog`)

A technical blog with a WYSIWYG editor at `/blog/admin`.

**Setup.** Copy `.env.example` to `.env.local` and set `ADMIN_PASSWORD`. Locally, that's all you need:
articles are stored in `.blog-data/posts.json` and uploads in `.blog-data/uploads` (gitignored).
In production (Vercel) also set:

- `DATABASE_URL`: any Postgres (e.g. Neon from the Vercel Marketplace). The `blog_posts` table is created automatically on first use.
- `BLOB_READ_WRITE_TOKEN`: Vercel Blob store for images and attachments (max 4 MB per file).

**Writing.** Sign in at `/blog/admin` → *New article*. Type `/` for the block menu (code, diff, equations, Mermaid,
callouts, tables, collapsible sections, images, embeds, sandboxed HTML, attachments) or use the toolbar.
Markdown shortcuts work (`##`, `>`, `-`, `1.`, `[ ]`, ```` ``` ````, `$x^2$`); press ⌘/ for all shortcuts.
Drafts autosave about a second after you stop typing, with a local backup that's offered back if a save didn't
reach the server. *Split* / *Preview* render the real article page (desktop or phone width) live.

**Publishing.** Each article keeps a *draft* and a separate *published snapshot*. Readers only ever see the
snapshot, so editing a live article is safe until you press *Update*. Pick a future date to schedule.

**Views, likes & comments.** Each live article shows views, likes and comment count top-right. Views count once per
reader per day (bots ignored); likes are one per browser via an anonymous cookie (stored hashed). Comments need a name
(email optional, never shown) and appear immediately; manage them in **/blog/admin/comments** (hide, show, delete,
reply; your replies get an *Author* badge). Spam defences: honeypot field, minimum fill time, 3 comments / 10 min per IP (IPs stored only
as salted hashes), and link-heavy comments are hidden automatically for you to review. Set `BLOG_SESSION_SECRET` so these hashes survive a
password change.

**Newsletter (Buttondown).** A *Subscribe* form sits at the end of every article (above the comments) and on
the blog homepage (`components/blog/Subscribe.tsx`). It posts to `/api/blog/subscribe`, which validates the email
and calls Buttondown's API with `BUTTONDOWN_API_KEY`. The key never reaches the browser, and double opt-in stays on.
New posts reach subscribers through Buttondown's RSS-to-email automation reading `https://satvikcode.com/blog/rss.xml`.
The feed's `guid` is the article's permanent id, so renaming a slug doesn't re-send a post. Without the key the form
shows a friendly error and the rest of the site is unaffected.

**Insights** (`/blog/admin/insights`, or `/admin/insights`; same login). Views, reads (30 s+ of active reading and
25% scrolled), full reads (reached the end after at least 40% of the reading time), likes, comments and email signups,
for 7 / 30 / 90 days, 12 months or all time. Per article, with daily charts, sources (referrer or `utm_source`),
countries, devices, Buttondown subscriber totals and an RSS-reader estimate. Only daily aggregate counters are
stored (`blog_metrics`, `blog_feed_clients`). Set `BLOG_TIMEZONE` (e.g. `Asia/Kolkata`) so days match yours.

**Resource insights** (`/blog/admin/resources/insights`). The same kind of daily counters for `/resources`: visitors,
link clicks and page opens per resource, searches (and the ones that found nothing), clicks through to blog posts,
sources, countries and devices. Visitors, clicks and opens count once per browser per day. Stored in `blog_metrics`
under `lib_*` names. Vercel Web Analytics (`components/SiteAnalytics.tsx`) also covers the whole site except the admin;
its numbers are in the Vercel dashboard.

**Blog structure**

```
lib/blog/            types, schema (shared editor/server), content utils, validation, store (postgres | fs),
                     service (publish/unpublish…), posts (cached public queries), auth, media, site config
components/blog/     editor/ (Tiptap editor, toolbar, slash menu, node views), renderer/ (JSON → React),
                     article/ (article page parts), admin/ (dashboard, editor page, preview), PostCard, BlogHeader
app/blog/            (public)/ homepage + [slug], admin/, rss.xml, media/ (local uploads); blog.css
app/api/blog/        auth + admin API (session-checked in middleware *and* in each handler)
```

Security: articles are stored as editor JSON and rendered from an allow-list of node types (no stored HTML is
injected). URLs and colours are validated, embeds are rebuilt from a provider allow-list, and custom HTML runs in a
sandboxed iframe without same-origin access. The admin uses an httpOnly SameSite=Strict signed cookie, and write
requests must come from the site's own origin.

## Compiler Engineering Resources (`/resources`)

A searchable library of compiler books, papers, courses and tools, managed from the same admin as the blog.

**Adding one.** `/blog/admin` → *Resources* → *New resource* → fill in → *Publish*. (`/admin/resources` also works.) It
appears on `/resources`, at `/resources/<slug>` and in the sitemap straight away. Drafts need only a title and are never
public; publishing checks that everything a visitor sees is filled in and that the link isn't already listed. Saving a
published resource updates the live page. Its address is fixed while it's published.

**Categories and collections.** *Resources* → *Categories* adds, renames, reorders and removes both. Categories are the
topic filter (one per resource); collections are the sections the page is laid out in (optional). Resource types and
difficulty levels are fixed lists in `lib/resources/types.ts`.

**Top of the page.** The *Start here* steps and the blog tag whose posts are linked (`compilers-tracing`) are set in
`lib/resources/start-here.ts`.

**Starter library.** *Resources* → *Starter library* imports the curated set in `lib/resources/starter.ts`, skipping links
you already have.

**Storage.** Same `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN` and login as the blog. The `library_resources` and
`library_terms` tables are created on first use. Locally, everything is in `.blog-data/resources.json`.

```
lib/resources/         types, filter (search + facets), store (postgres | fs), service (validate, publish…), public (cached query)
components/resources/  ResourceLibrary (client search and filters), ResourceCard
app/resources/         (library)/ list page, [slug]/ detail page; admin UI in components/blog/admin/Resource*.tsx
```
