"use client";

// Building blocks shared by the article and resource insights pages.

import { useMemo, useState } from "react";
import type { Ranked, RangeKey } from "@/lib/blog/insights";
import { cn } from "@/lib/utils";

export const RANGE_LABEL: Record<RangeKey, string> = { "7d": "7 days", "30d": "30 days", "90d": "90 days", "365d": "12 months", all: "All time" };
const nf = new Intl.NumberFormat("en");
export const fmt = (n: number) => nf.format(Math.round(n));
export const pct = (num: number, den: number) => (den > 0 ? `${Math.round((num / den) * 100)}%` : "–");
export const regionName = (() => {
  try {
    const dn = new Intl.DisplayNames(["en"], { type: "region" });
    return (code: string) => dn.of(code) ?? code;
  } catch {
    return (code: string) => code;
  }
})();
export const shortDay = (day: string, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en", { ...opts, timeZone: "UTC" });

export const sourceLabel = (s: string) => (s === "(direct)" ? "Direct / unknown" : s === "(internal)" ? "Your site (internal links)" : s);

export function RangePicker({ range, onChange }: { range: RangeKey; onChange: (r: RangeKey) => void }) {
  return (
    <div role="group" aria-label="Date range" className="flex gap-1 overflow-x-auto rounded-lg border border-line p-0.5">
      {(Object.keys(RANGE_LABEL) as RangeKey[]).map((r) => (
        <button
          key={r}
          type="button"
          aria-pressed={range === r}
          onClick={() => onChange(r)}
          className={cn("whitespace-nowrap rounded-md px-2 py-1.5 text-[0.8125rem] font-medium transition-colors sm:px-3", range === r ? "bg-fg text-bg" : "text-muted hover:bg-subtle hover:text-fg")}
        >
          {RANGE_LABEL[r]}
        </button>
      ))}
    </div>
  );
}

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

export type Tile = { label: string; value: number; before?: number; sub?: string; help: string };

export function Tiles({ label, tiles, className }: { label: string; tiles: Tile[]; className?: string }) {
  return (
    <section aria-label={label} className={cn("mt-8 grid grid-cols-2 gap-3", className)}>
      {tiles.map((t) => (
        <div key={t.label} className="rounded-xl border border-line p-4" title={t.help}>
          <p className="text-[0.8125rem] font-medium text-muted">{t.label}</p>
          <p className="mt-1 font-serif text-3xl font-semibold tabular-nums tracking-tight text-fg">{fmt(t.value)}</p>
          <div className="mt-1 flex min-h-[1.25rem] flex-col gap-0.5">
            {t.sub && <span className="text-xs font-medium text-fg">{t.sub}</span>}
            <Delta now={t.value} before={t.before} />
          </div>
        </div>
      ))}
    </section>
  );
}

// ---------------- Daily chart ----------------

function niceMax(v: number) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

type Metric<K extends string> = { key: K; label: string };

/** One bar per day (per week for long ranges), switchable between metrics. `metrics` must be a constant. */
export function DailyChart<K extends string>({ series, metrics }: { series: ({ day: string } & Record<K, number>)[]; metrics: readonly Metric<K>[] }) {
  const [metric, setMetric] = useState<K>(metrics[0].key);
  const [active, setActive] = useState<number | null>(null);

  // Long ranges are bucketed by week so bars stay legible.
  const buckets = useMemo(() => {
    const sums = (points: typeof series) => Object.fromEntries(metrics.map((m) => [m.key, points.reduce((s, p) => s + p[m.key], 0)])) as Record<K, number>;
    if (series.length <= 92)
      return series.map((p) => ({ day: p.day, label: shortDay(p.day, { weekday: "short", month: "short", day: "numeric" }), short: shortDay(p.day), n: sums([p]) }));
    const out: { day: string; label: string; short: string; n: Record<K, number> }[] = [];
    for (let i = 0; i < series.length; i += 7) {
      const chunk = series.slice(i, i + 7);
      out.push({
        day: chunk[0].day,
        label: `Week of ${shortDay(chunk[0].day, { month: "short", day: "numeric", year: "numeric" })}`,
        short: shortDay(chunk[0].day),
        n: sums(chunk),
      });
    }
    return out;
  }, [series, metrics]);

  const weekly = series.length > 92;
  const max = niceMax(Math.max(0, ...buckets.map((b) => b.n[metric])));
  const total = buckets.reduce((s, b) => s + b.n[metric], 0);
  const label = metrics.find((m) => m.key === metric)!.label;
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
          {metrics.map((m) => (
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
              const v = b.n[metric];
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
                <p className="text-sm font-semibold tabular-nums text-fg">{fmt(buckets[shown].n[metric])}</p>
                <p className="text-muted">{buckets[shown].label}</p>
                <p className="mt-1 tabular-nums text-muted">
                  {metrics.map((m) => `${fmt(buckets[shown].n[m.key])} ${m.label.toLowerCase()}`).join(" · ")}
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
            {shown !== null && buckets[shown] ? `${buckets[shown].label}: ${fmt(buckets[shown].n[metric])} ${label.toLowerCase()}` : ""}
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
                {metrics.map((m) => (
                  <th key={m.key} className="px-3 py-2 text-right font-medium">
                    {m.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...buckets].reverse().map((b) => (
                <tr key={b.day} className="border-t border-line">
                  <td className="px-3 py-1.5 text-fg">{b.label}</td>
                  {metrics.map((m) => (
                    <td key={m.key} className="px-3 py-1.5 text-right tabular-nums text-fg">
                      {fmt(b.n[m.key])}
                    </td>
                  ))}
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

export function Breakdown({ title, hint, rows, label }: { title: string; hint?: string; rows: Ranked; label: (name: string) => string }) {
  const total = rows.reduce((s, r) => s + r.n, 0);
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <section aria-label={title} className="min-w-0 rounded-xl border border-line p-5">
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
