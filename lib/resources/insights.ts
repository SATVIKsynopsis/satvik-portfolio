import "server-only";
import { addDays, dayOf, TIME_ZONE } from "@/lib/blog/analytics";
import { rank, RANGES, type RangeKey, type Ranked } from "@/lib/blog/insights";
import { getPublishedPostsSafe } from "@/lib/blog/posts";
import { getStore } from "@/lib/blog/store";
import { LIBRARY_PREFIX, type MetricRow } from "@/lib/blog/types";
import { METRIC } from "./metrics";
import { getResourceStore } from "./store";
import type { ResourceStatus } from "./types";

export type LibraryTotals = { visitors: number; clicks: number; opens: number; searches: number; posts: number };
export type LibraryDay = { day: string; visitors: number; clicks: number; opens: number };
export type ResourceInsight = { id: string; title: string; slug: string; category: string; status: ResourceStatus; clicks: number; opens: number };

export type LibraryInsights = {
  timeZone: string;
  trackingSince: string | null;
  totals: LibraryTotals;
  previous: LibraryTotals | null;
  series: LibraryDay[];
  resources: ResourceInsight[];
  places: Ranked;
  searches: Ranked;
  noResults: Ranked;
  posts: Ranked;
  sources: Ranked;
  countries: Ranked;
  devices: Ranked;
};

const count = (rows: MetricRow[], metric: string) => rows.reduce((s, r) => (r.metric === metric ? s + r.n : s), 0);
const totals = (rows: MetricRow[]): LibraryTotals => ({
  visitors: count(rows, METRIC.visit),
  clicks: count(rows, METRIC.click),
  opens: count(rows, METRIC.open),
  searches: count(rows, METRIC.search),
  posts: count(rows, METRIC.post),
});

export async function getLibraryInsights(range: RangeKey): Promise<LibraryInsights> {
  const today = dayOf();
  const span = RANGES[range];
  const prevFrom = span ? addDays(today, -(span * 2) + 1) : "";
  const store = getResourceStore();
  const [all, records, terms, articles] = await Promise.all([getStore().metrics(prevFrom), store.list(), store.terms(), getPublishedPostsSafe()]);

  const rows = all.filter((r) => r.metric.startsWith(LIBRARY_PREFIX));
  const trackingSince = rows.reduce<string | null>((min, r) => (min === null || r.day < min ? r.day : min), null);
  const from = span ? addDays(today, -span + 1) : trackingSince ?? today;
  const current = rows.filter((r) => r.day >= from);

  const byDay = new Map<string, LibraryDay>();
  for (let d = from; d <= today; d = addDays(d, 1)) byDay.set(d, { day: d, visitors: 0, clicks: 0, opens: 0 });
  const byResource = new Map<string, { clicks: number; opens: number }>();
  for (const r of current) {
    const day = byDay.get(r.day);
    if (r.metric === METRIC.visit && day) day.visitors += r.n;
    if (r.metric !== METRIC.click && r.metric !== METRIC.open) continue;
    const k = r.metric === METRIC.click ? "clicks" : "opens";
    if (day) day[k] += r.n;
    const t = byResource.get(r.postId) ?? { clicks: 0, opens: 0 };
    t[k] += r.n;
    byResource.set(r.postId, t);
  }

  const category = new Map(terms.filter((t) => t.kind === "category").map((t) => [t.id, t.name]));
  const articleTitle = new Map(articles.map((p) => [p.slug, p.title]));
  return {
    timeZone: TIME_ZONE,
    trackingSince,
    totals: totals(current),
    previous: span ? totals(rows.filter((r) => r.day < from)) : null,
    series: [...byDay.values()],
    resources: records
      .filter((r) => r.status === "published" || byResource.has(r.id))
      .map((r) => ({
        id: r.id,
        title: r.fields.title || "Untitled",
        slug: r.slug,
        category: category.get(r.fields.category) ?? "",
        status: r.status,
        ...(byResource.get(r.id) ?? { clicks: 0, opens: 0 }),
      }))
      .sort((a, b) => b.clicks - a.clicks || b.opens - a.opens || a.title.localeCompare(b.title)),
    places: rank(current, METRIC.click),
    searches: rank(current, METRIC.search),
    noResults: rank(current, METRIC.noResults),
    posts: rank(current, METRIC.post).map((p) => ({ ...p, name: articleTitle.get(p.name) ?? p.name })),
    sources: rank(current, METRIC.source),
    countries: rank(current, METRIC.country),
    devices: rank(current, METRIC.device),
  };
}
