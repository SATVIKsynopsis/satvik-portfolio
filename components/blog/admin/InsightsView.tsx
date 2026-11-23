"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import ThemeToggle from "@/components/ThemeToggle";
import type { DayPoint, Insights, PostInsight, Ranked, RangeKey, Totals } from "@/lib/blog/insights";
import { cn } from "@/lib/utils";
import { I } from "../icons";

const RANGE_LABEL: Record<RangeKey, string> = { "7d": "7 days", "30d": "30 days", "90d": "90 days", "365d": "12 months", all: "All time" };
const nf = new Intl.NumberFormat("en");
const fmt = (n: number) => nf.format(Math.round(n));
const pct = (num: number, den: number) => (den > 0 ? `${Math.round((num / den) * 100)}%` : "–");
const regionName = (() => {
  try {
    const dn = new Intl.DisplayNames(["en"], { type: "region" });
    return (code: string) => dn.of(code) ?? code;
  } catch {
    return (code: string) => code;
  }
})();
const shortDay = (day: string, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en", { ...opts, timeZone: "UTC" });

type Props = { data: Insights | null; error: string | null; range: RangeKey; postId: string | null };

export default function InsightsView({ data, error, range, postId }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const go = (patch: { range?: RangeKey; post?: string | null }) => {
    const p = new URLSearchParams();
    const r = patch.range ?? range;
    const post = patch.post === undefined ? postId : patch.post;
    if (r !== "30d") p.set("range", r);
    if (post) p.set("post", post);
    const qs = p.toString();
    startTransition(() => router.push(`/blog/admin/insights${qs ? `?${qs}` : ""}`, { scroll: false }));
  };

  const selected = data?.posts.find((p) => p.id === postId) ?? null;

  return (
    <div className="min-h-dvh bg-bg">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-wide items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <div className="flex items-center gap-1">
            <Link href="/blog/admin" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-muted hover:text-fg">
              <I.ArrowLeft className="h-4 w-4" /> Articles
            </Link>
            <Link href="/blog/admin/comments" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-muted hover:text-fg">
              <I.Message className="h-4 w-4" /> Comments
            </Link>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-wide px-5 py-10 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-fg">Insights</h1>
            <p className="mt-1 text-sm text-muted">
              {selected ? (
                <>
                  Showing <strong className="text-fg">{selected.title}</strong>.{" "}
                  <button type="button" onClick={() => go({ post: null })} className="font-semibold text-accent hover:underline">
                    Show all articles
                  </button>
                </>
              ) : (
                "Readers, reading depth, engagement and subscribers across the blog."
              )}
            </p>
          </div>
        </div>

        {/* Filters: one row, scoping everything below. */}
        <div className="sticky top-0 z-10 -mx-5 mt-6 flex flex-wrap items-center gap-3 border-b border-line bg-bg px-5 py-3 lg:-mx-8 lg:px-8">
          <div role="group" aria-label="Date range" className="flex gap-1 overflow-x-auto rounded-lg border border-line p-0.5">
            {(Object.keys(RANGE_LABEL) as RangeKey[]).map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={range === r}
                onClick={() => go({ range: r })}
                className={cn("whitespace-nowrap rounded-md px-2 py-1.5 text-[0.8125rem] font-medium transition-colors sm:px-3", range === r ? "bg-fg text-bg" : "text-muted hover:bg-subtle hover:text-fg")}
              >
                {RANGE_LABEL[r]}
              </button>
            ))}
          </div>
          {data && data.posts.length > 0 && (
            <label className="flex min-w-0 items-center gap-2 text-[0.8125rem] text-muted">
              <span className="shrink-0">Article</span>
              <select
                value={postId ?? ""}
                onChange={(e) => go({ post: e.target.value || null })}
                className="h-9 min-w-0 max-w-[22rem] rounded-lg border border-line bg-bg px-2.5 text-[0.8125rem] font-medium text-fg focus:border-fg focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
              >
                <option value="">All articles</option>
                {data.posts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          {pending && <span className="text-xs text-muted" role="status">Updating…</span>}
        </div>

        {error && (
          <div role="alert" className="mt-6 rounded-lg border border-accent px-4 py-3 text-sm text-fg">
            <strong className="text-accent">Couldn’t load insights.</strong> {error}
          </div>
        )}

        {data && (
          <div className={cn("transition-opacity", pending && "opacity-60")}>
            <Kpis totals={data.totals} previous={data.previous} rangeLabel={RANGE_LABEL[range]} />
            {!postId && <Audience data={data} />}
            <DailyChart series={data.series} />
            <div className="mt-8 grid gap-6 lg:grid-cols-3">
              <Breakdown title="Sources" hint="Where readers came from (referrer, or a utm_source / ref tag)" rows={data.sources} label={sourceLabel} />
              <Breakdown title="Countries" hint="From Vercel’s edge network" rows={data.countries} label={(c) => regionName(c)} />
              <Breakdown title="Devices" rows={data.devices} label={(d) => d[0].toUpperCase() + d.slice(1)} />
            </div>
            {!postId && <PostsTable posts={data.posts} onSelect={(id) => go({ post: id })} />}
            <Notes data={data} />
          </div>
        )}
      </main>
    </div>
  );
}

const sourceLabel = (s: string) => (s === "(direct)" ? "Direct / unknown" : s === "(internal)" ? "Your site (internal links)" : s);

// ---------------- KPI tiles ----------------

function Delta({ now, before }: { now: number; before: number | undefined }) {
  if (before === undefined) return null;
  if (before === 0) return now > 0 ? <span className="text-xs text-muted">new this period</span> : <span className="text-xs text-muted">no change</span>;
  const d = (now - before) / before;
  const up = d >= 0;
  return (
    <span className="text-xs text-muted">
      <span className={cn("font-semibold", up ? "text-[var(--st-pub)]" : "text-accent")}>
        {up ? "▲" : "▼"} {Math.abs(Math.round(d * 100))}%
      </span>{" "}
      vs previous
    </span>
  );
}

function Kpis({ totals, previous, rangeLabel }: { totals: Totals; previous: Totals | null; rangeLabel: string }) {
  const tiles: { label: string; value: number; key: keyof Totals; sub?: string; help: string }[] = [
    { label: "Views", value: totals.views, key: "views", help: "Article page views, one per reader per article per day. Bots excluded." },
    { label: "Reads", value: totals.reads, key: "reads", sub: `${pct(totals.reads, totals.views)} of views`, help: "At least 30 s of active reading and a quarter of the article scrolled." },
    { label: "Full reads", value: totals.fullReads, key: "fullReads", sub: `${pct(totals.fullReads, totals.views)} completion`, help: "Reached the end after spending at least 40% of the estimated reading time." },
    { label: "Likes", value: totals.likes, key: "likes", help: "New likes (net of unlikes)." },
    { label: "Comments", value: totals.comments, key: "comments", help: "Visible reader comments (your replies excluded)." },
    { label: "Email signups", value: totals.subscribes, key: "subscribes", help: "New newsletter signups from this site’s forms (before confirmation)." },
  ];
  return (
    <section aria-label={`Totals for ${rangeLabel}`} className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {tiles.map((t) => (
        <div key={t.label} className="rounded-xl border border-line p-4" title={t.help}>
          <p className="text-[0.8125rem] font-medium text-muted">{t.label}</p>
          <p className="mt-1 font-serif text-3xl font-semibold tabular-nums tracking-tight text-fg">{fmt(t.value)}</p>
          <div className="mt-1 flex min-h-[1.25rem] flex-col gap-0.5">
            {t.sub && <span className="text-xs font-medium text-fg">{t.sub}</span>}
            <Delta now={t.value} before={previous?.[t.key]} />
          </div>
        </div>
      ))}
    </section>
  );
}

// ---------------- Audience (newsletter + RSS) ----------------

function Audience({ data }: { data: Insights }) {
  const { newsletter, rss } = data;
  const stats = newsletter.stats;
  return (
    <section aria-label="Audience" className="mt-6 grid gap-3 md:grid-cols-2">
      <div className="rounded-xl border border-line p-5">
        <div className="flex items-center gap-2 text-[0.8125rem] font-medium text-muted">
          <I.Mail className="h-4 w-4" /> Newsletter subscribers
        </div>
        {!newsletter.configured ? (
          <p className="mt-3 text-sm text-muted">
            Not connected. Add <code className="rounded bg-subtle px-1 font-mono text-[0.8125rem] text-fg">BUTTONDOWN_API_KEY</code> to show your subscriber count here.
          </p>
        ) : stats && "error" in stats ? (
          <p className="mt-3 text-sm text-accent">Couldn’t reach Buttondown: {stats.error}</p>
        ) : stats ? (
          <>
            <p className="mt-1 font-serif text-4xl font-semibold tabular-nums tracking-tight text-fg">{fmt(stats.subscribers)}</p>
            <p className="mt-1 text-sm text-muted">
              confirmed on Buttondown{stats.unconfirmed > 0 && <> · {fmt(stats.unconfirmed)} waiting to confirm</>}
            </p>
          </>
        ) : null}
        {newsletter.signupsBySource.length > 0 && (
          <p className="mt-3 border-t border-line pt-3 text-xs text-muted">
            Signups from this site in this period:{" "}
            {newsletter.signupsBySource.map((s, i) => (
              <span key={s.name}>
                {i > 0 && " · "}
                <strong className="font-semibold text-fg">{fmt(s.n)}</strong> {s.name === "home" ? "homepage" : s.name}
              </span>
            ))}
          </p>
        )}
      </div>

      <div className="rounded-xl border border-line p-5">
        <div className="flex items-center gap-2 text-[0.8125rem] font-medium text-muted">
          <I.Rss className="h-4 w-4" /> RSS readers
        </div>
        <p className="mt-1 font-serif text-4xl font-semibold tabular-nums tracking-tight text-fg">≈ {fmt(rss.readers)}</p>
        <p className="mt-1 text-sm text-muted">
          estimated from the last {rss.windowDays} days · {fmt(rss.fetches)} feed {rss.fetches === 1 ? "fetch" : "fetches"} in this period
        </p>
        {rss.apps.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-line pt-3 text-xs text-muted">
            {rss.apps.slice(0, 8).map((a) => (
              <li key={a.name}>
                <strong className="font-semibold text-fg">{fmt(a.readers)}</strong> {a.name}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

// ---------------- Daily chart ----------------

type MetricKey = "views" | "reads" | "fullReads";
const METRICS: { key: MetricKey; label: string }[] = [
  { key: "views", label: "Views" },
  { key: "reads", label: "Reads" },
  { key: "fullReads", label: "Full reads" },
];

function niceMax(v: number) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

function DailyChart({ series }: { series: DayPoint[] }) {
  const [metric, setMetric] = useState<MetricKey>("views");
  const [active, setActive] = useState<number | null>(null);

  // Long ranges are bucketed by week so bars stay legible.
  const buckets = useMemo(() => {
    if (series.length <= 92) return series.map((p) => ({ label: shortDay(p.day, { weekday: "short", month: "short", day: "numeric" }), short: shortDay(p.day), ...p }));
    const out: (DayPoint & { label: string; short: string })[] = [];
    for (let i = 0; i < series.length; i += 7) {
      const chunk = series.slice(i, i + 7);
      out.push({
        day: chunk[0].day,
        label: `Week of ${shortDay(chunk[0].day, { month: "short", day: "numeric", year: "numeric" })}`,
        short: shortDay(chunk[0].day),
        views: chunk.reduce((s, p) => s + p.views, 0),
        reads: chunk.reduce((s, p) => s + p.reads, 0),
        fullReads: chunk.reduce((s, p) => s + p.fullReads, 0),
      });
    }
    return out;
  }, [series]);

  const weekly = series.length > 92;
  const max = niceMax(Math.max(0, ...buckets.map((b) => b[metric])));
  const total = buckets.reduce((s, b) => s + b[metric], 0);
  const label = METRICS.find((m) => m.key === metric)!.label;
  const shown = active ?? null;
  const ticks = [max, max / 2, 0];
  const xLabels = buckets.length > 1 ? [0, Math.floor((buckets.length - 1) / 2), buckets.length - 1] : [0];

  const onKey = (e: React.KeyboardEvent) => {
    if (!buckets.length) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      setActive((a) => Math.min(buckets.length - 1, Math.max(0, (a ?? (e.key === "ArrowRight" ? -1 : buckets.length)) + (e.key === "ArrowRight" ? 1 : -1))));
    } else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(buckets.length - 1);
  };

  return (
    <section aria-labelledby="chart-title" className="mt-8 rounded-xl border border-line p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="chart-title" className="text-base font-semibold text-fg">
          {label} {weekly ? "per week" : "per day"} <span className="ml-1 font-normal tabular-nums text-muted">{fmt(total)} total</span>
        </h2>
        <div role="group" aria-label="Metric" className="flex gap-1">
          {METRICS.map((m) => (
            <button
              key={m.key}
              type="button"
              aria-pressed={metric === m.key}
              onClick={() => setMetric(m.key)}
              className={cn("rounded-md px-2.5 py-1 text-[0.8125rem] font-medium transition-colors", metric === m.key ? "bg-subtle text-fg ring-1 ring-inset ring-line" : "text-muted hover:text-fg")}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 flex gap-3">
        {/* y axis */}
        <div aria-hidden className="flex h-48 w-8 shrink-0 flex-col justify-between text-right text-[0.6875rem] tabular-nums text-muted">
          {ticks.map((t) => (
            <span key={t} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">
              {fmt(t)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          {/* recessive grid */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 flex h-48 flex-col justify-between">
            {ticks.map((t) => (
              <div key={t} className={cn("border-t", t === 0 ? "border-line" : "border-dashed")} style={t === 0 ? undefined : { borderColor: "color-mix(in srgb, var(--color-border) 70%, transparent)" }} />
            ))}
          </div>
          <div
            role="img"
            tabIndex={0}
            aria-label={`${label} ${weekly ? "per week" : "per day"}: ${fmt(total)} in total. Use the left and right arrow keys to read individual ${weekly ? "weeks" : "days"}; a table version follows.`}
            onKeyDown={onKey}
            onBlur={() => setActive(null)}
            onPointerLeave={() => setActive(null)}
            className="relative flex h-48 items-end focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-accent)]"
            style={{ gap: buckets.length > 60 ? 1 : 2 }}
          >
            {buckets.map((b, i) => {
              const v = b[metric];
              const h = max ? (v / max) * 100 : 0;
              return (
                <div key={b.day} className="relative flex h-full min-w-0 flex-1 items-end" onPointerEnter={() => setActive(i)} onPointerMove={() => active !== i && setActive(i)}>
                  <div
                    className="w-full rounded-t-[4px] transition-[filter]"
                    style={{ height: v > 0 ? `max(${h}%, 2px)` : 0, background: "var(--chart-1)", filter: shown === i ? "brightness(1.15)" : undefined, outline: shown === i ? "2px solid var(--chart-1)" : undefined, outlineOffset: 1 }}
                  />
                </div>
              );
            })}
            {shown !== null && buckets[shown] && (
              <div
                role="presentation"
                className="pointer-events-none absolute bottom-full z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-line bg-bg px-3 py-2 text-xs shadow-lg"
                style={{ left: `${((shown + 0.5) / buckets.length) * 100}%` }}
              >
                <p className="text-sm font-semibold tabular-nums text-fg">{fmt(buckets[shown][metric])}</p>
                <p className="text-muted">{buckets[shown].label}</p>
                <p className="mt-1 tabular-nums text-muted">
                  {fmt(buckets[shown].views)} views · {fmt(buckets[shown].reads)} reads · {fmt(buckets[shown].fullReads)} full
                </p>
              </div>
            )}
          </div>
          <div aria-hidden className="relative mt-2 h-4 text-[0.6875rem] text-muted">
            {xLabels.map((i, k) => (
              <span
                key={i}
                className={cn("absolute whitespace-nowrap", k === 0 ? "left-0" : k === xLabels.length - 1 ? "right-0" : "-translate-x-1/2")}
                style={k > 0 && k < xLabels.length - 1 ? { left: `${((i + 0.5) / buckets.length) * 100}%` } : undefined}
              >
                {buckets[i]?.short}
              </span>
            ))}
          </div>
          <p className="sr-only" aria-live="polite">
            {shown !== null && buckets[shown] ? `${buckets[shown].label}: ${fmt(buckets[shown][metric])} ${label.toLowerCase()}` : ""}
          </p>
        </div>
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-[0.8125rem] font-medium text-muted hover:text-fg">Show as table</summary>
        <div className="mt-3 max-h-72 overflow-auto rounded-lg border border-line">
          <table className="w-full text-left text-[0.8125rem]">
            <thead className="sticky top-0 bg-subtle text-muted">
              <tr>
                <th className="px-3 py-2 font-medium">{weekly ? "Week" : "Day"}</th>
                <th className="px-3 py-2 text-right font-medium">Views</th>
                <th className="px-3 py-2 text-right font-medium">Reads</th>
                <th className="px-3 py-2 text-right font-medium">Full reads</th>
              </tr>
            </thead>
            <tbody>
              {[...buckets].reverse().map((b) => (
                <tr key={b.day} className="border-t border-line">
                  <td className="px-3 py-1.5 text-fg">{b.label}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums text-fg">{fmt(b.views)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums text-fg">{fmt(b.reads)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums text-fg">{fmt(b.fullReads)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

// ---------------- Breakdowns ----------------

function Breakdown({ title, hint, rows, label }: { title: string; hint?: string; rows: Ranked; label: (name: string) => string }) {
  const total = rows.reduce((s, r) => s + r.n, 0);
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <section aria-label={title} className="rounded-xl border border-line p-5">
      <h2 className="text-base font-semibold text-fg">{title}</h2>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No data yet for this period.</p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {rows.map((r) => (
            <li key={r.name} title={`${label(r.name)}: ${fmt(r.n)} (${pct(r.n, total)})`}>
              <div className="flex items-baseline justify-between gap-3 text-[0.8125rem]">
                <span className="min-w-0 truncate text-fg">{label(r.name)}</span>
                <span className="shrink-0 tabular-nums text-muted">
                  <strong className="font-semibold text-fg">{fmt(r.n)}</strong> · {pct(r.n, total)}
                </span>
              </div>
              <div aria-hidden className="mt-1 h-1.5 rounded-full bg-subtle">
                <div className="h-full rounded-full" style={{ width: `${(r.n / max) * 100}%`, background: "var(--chart-1)" }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ---------------- Articles table ----------------

type SortKey = "title" | keyof Totals | "readRate" | "completion";
const COLS: { key: SortKey; label: string; help?: string }[] = [
  { key: "views", label: "Views" },
  { key: "reads", label: "Reads" },
  { key: "readRate", label: "Read rate", help: "Reads ÷ views" },
  { key: "fullReads", label: "Full reads" },
  { key: "completion", label: "Completion", help: "Full reads ÷ views" },
  { key: "likes", label: "Likes" },
  { key: "comments", label: "Comments" },
  { key: "subscribes", label: "Signups", help: "Newsletter signups from this article’s form" },
];

function value(p: PostInsight, k: SortKey): number | string {
  if (k === "title") return p.title.toLowerCase();
  if (k === "readRate") return p.views ? p.reads / p.views : -1;
  if (k === "completion") return p.views ? p.fullReads / p.views : -1;
  return p[k];
}

function PostsTable({ posts, onSelect }: { posts: PostInsight[]; onSelect: (id: string) => void }) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "views", dir: -1 });
  const sorted = useMemo(
    () =>
      [...posts].sort((a, b) => {
        const x = value(a, sort.key);
        const y = value(b, sort.key);
        return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
      }),
    [posts, sort],
  );
  const header = (key: SortKey, label: string, help?: string, left = false) => (
    <th scope="col" aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className={cn("px-3 py-2.5 font-medium", left ? "text-left" : "text-right")}>
      <button
        type="button"
        title={help}
        onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : key === "title" ? 1 : -1 }))}
        className={cn("inline-flex items-center gap-1 whitespace-nowrap hover:text-fg", sort.key === key && "text-fg")}
      >
        {label}
        <span aria-hidden className={cn("text-[0.625rem]", sort.key !== key && "opacity-0")}>
          {sort.dir === 1 ? "▲" : "▼"}
        </span>
      </button>
    </th>
  );

  return (
    <section aria-labelledby="posts-title" className="mt-8">
      <h2 id="posts-title" className="text-base font-semibold text-fg">
        Articles
      </h2>
      {posts.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-line px-6 py-10 text-center text-sm text-muted">Publish an article to start collecting insights.</p>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[56rem] text-sm">
            <thead className="bg-subtle text-[0.8125rem] text-muted">
              <tr>
                {header("title", "Article", undefined, true)}
                {COLS.map((c) => header(c.key, c.label, c.help))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((p) => (
                <tr key={p.id} className="border-t border-line">
                  <td className="max-w-[20rem] px-3 py-2.5">
                    <button type="button" onClick={() => onSelect(p.id)} className="block max-w-full truncate text-left font-semibold text-fg hover:text-accent" title="Show insights for this article">
                      {p.title}
                    </button>
                    <span className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                      {p.status === "published" ? (
                        <a href={`/blog/${p.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-fg">
                          /blog/{p.slug} <I.External className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="capitalize">{p.status === "draft" ? "Unpublished" : p.status}</span>
                      )}
                    </span>
                  </td>
                  <Num v={p.views} />
                  <Num v={p.reads} />
                  <td className="px-3 py-2.5 text-right tabular-nums text-muted">{pct(p.reads, p.views)}</td>
                  <Num v={p.fullReads} />
                  <td className="px-3 py-2.5 text-right tabular-nums text-muted">{pct(p.fullReads, p.views)}</td>
                  <Num v={p.likes} />
                  <Num v={p.comments} />
                  <Num v={p.subscribes} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

const Num = ({ v }: { v: number }) => <td className={cn("px-3 py-2.5 text-right tabular-nums", v ? "text-fg" : "text-muted")}>{fmt(v)}</td>;

// ---------------- Footnotes ----------------

function Notes({ data }: { data: Insights }) {
  return (
    <section aria-label="How these numbers work" className="mt-10 border-t border-line pt-6 text-xs leading-relaxed text-muted">
      <ul className="grid gap-x-8 gap-y-1.5 md:grid-cols-2">
        <li>
          <strong className="text-fg">Views</strong> count one per reader per article per day; bots and crawlers are excluded.
        </li>
        <li>
          <strong className="text-fg">Reads</strong>: 30+ seconds of active reading and at least a quarter of the article scrolled.
        </li>
        <li>
          <strong className="text-fg">Full reads</strong>: reached the end after at least 40% of the estimated reading time.
        </li>
        <li>
          <strong className="text-fg">RSS readers</strong> is an estimate: hosted readers (Feedly, Inoreader…) report their subscriber counts, and every other app counts once.
        </li>
        <li>Only daily totals are stored on the server: no analytics cookies, no IP addresses, no per-reader history.</li>
        <li>
          Days are in {data.timeZone}
          {data.trackingSince ? `; detailed tracking started ${shortDay(data.trackingSince, { month: "short", day: "numeric", year: "numeric" })} (all-time views and likes include earlier totals)` : ""}.
        </li>
      </ul>
    </section>
  );
}
