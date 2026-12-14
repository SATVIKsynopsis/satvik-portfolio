import "server-only";
import { addDays, dayOf, TIME_ZONE } from "./analytics";
import { postStatus } from "./content";
import { newsletterStats, newsletterConfigured, type NewsletterStats } from "./newsletter";
import { getStore } from "./store";
import { LIBRARY_PREFIX, type MetricRow } from "./types";

export const RANGES = { "7d": 7, "30d": 30, "90d": 90, "365d": 365, all: 0 } as const;
export type RangeKey = keyof typeof RANGES;
export const isRange = (v: unknown): v is RangeKey => typeof v === "string" && v in RANGES;

export type Totals = { views: number; reads: number; fullReads: number; likes: number; comments: number; subscribes: number };
export type DayPoint = { day: string; views: number; reads: number; fullReads: number };
export type Ranked = { name: string; n: number }[];
export type PostInsight = Totals & { id: string; title: string; slug: string; status: string; publishedAt: string | null };

export type Insights = {
  range: RangeKey;
  from: string;
  to: string;
  timeZone: string;
  /** First day any analytics were recorded (views/likes from before then only exist as lifetime totals). */
  trackingSince: string | null;
  postId: string | null;
  totals: Totals;
  previous: Totals | null;
  series: DayPoint[];
  posts: PostInsight[];
  sources: Ranked;
  countries: Ranked;
  devices: Ranked;
  newsletter: { configured: boolean; stats: NewsletterStats | null; signupsBySource: Ranked };
  rss: { readers: number; apps: { name: string; readers: number; hosted: boolean }[]; fetches: number; windowDays: number };
};

const zero = (): Totals => ({ views: 0, reads: 0, fullReads: 0, likes: 0, comments: 0, subscribes: 0 });
const METRIC_KEY: Record<string, keyof Totals> = { view: "views", read: "reads", full_read: "fullReads", like: "likes", subscribe: "subscribes" };

export function rank(rows: MetricRow[], metric: string, limit = 12): Ranked {
  const m = new Map<string, number>();
  for (const r of rows) if (r.metric === metric) m.set(r.dim, (m.get(r.dim) ?? 0) + r.n);
  return [...m.entries()]
    .map(([name, n]) => ({ name, n }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))
    .slice(0, limit);
}

const RSS_WINDOW_DAYS = 7;

export async function getInsights(range: RangeKey, postId: string | null): Promise<Insights> {
  const store = getStore();
  const today = dayOf();
  const span = RANGES[range];
  const prevFrom = span ? addDays(today, -(span * 2) + 1) : "";

  const [posts, lifetime, allMetrics, comments, feed, nl] = await Promise.all([
    store.list(),
    store.countsByPost(),
    store.metrics(prevFrom),
    store.listComments({ status: "approved" }),
    store.feedClients(addDays(today, -(RSS_WINDOW_DAYS - 1))),
    newsletterStats(),
  ]);

  // The resource library has its own page (lib/resources/insights.ts).
  const metrics = allMetrics.filter((r) => !r.metric.startsWith(LIBRARY_PREFIX));
  const trackingSince = metrics.reduce<string | null>((min, r) => (min === null || r.day < min ? r.day : min), null);
  const from = span ? addDays(today, -span + 1) : (trackingSince && trackingSince < today ? trackingSince : today);
  const prevTo = addDays(from, -1);

  const scoped = postId ? metrics.filter((r) => r.postId === postId) : metrics;
  const inRange = scoped.filter((r) => r.day >= from);
  const inPrev = span ? scoped.filter((r) => r.day >= prevFrom && r.day <= prevTo) : [];

  const sum = (rows: MetricRow[], cs: typeof comments, fromDay: string, toDay: string): Totals => {
    const t = zero();
    for (const r of rows) {
      const k = METRIC_KEY[r.metric];
      if (k) t[k] += r.n;
    }
    t.comments = cs.filter((c) => (!postId || c.postId === postId) && !c.isAuthor && dayOf(c.createdAt) >= fromDay && dayOf(c.createdAt) <= toDay).length;
    return t;
  };

  // Per-article rows.
  const perPost = new Map<string, Totals>();
  for (const r of inRange) {
    const k = METRIC_KEY[r.metric];
    if (!k || !r.postId) continue;
    const t = perPost.get(r.postId) ?? zero();
    t[k] += r.n;
    perPost.set(r.postId, t);
  }
  for (const c of comments) {
    if (c.isAuthor || (span && dayOf(c.createdAt) < from)) continue;
    const t = perPost.get(c.postId) ?? zero();
    t.comments++;
    perPost.set(c.postId, t);
  }

  const rows: PostInsight[] = posts
    .filter((p) => p.published || perPost.has(p.id) || lifetime[p.id]?.views)
    .map((p) => {
      const t = perPost.get(p.id) ?? zero();
      const life = lifetime[p.id];
      if (range === "all" && life) {
        // Lifetime counters predate daily tracking, so they're the truth for "all time".
        t.views = Math.max(t.views, life.views);
        t.likes = life.likes;
      }
      t.likes = Math.max(0, t.likes);
      return {
        ...t,
        id: p.id,
        title: p.published?.title || p.draft.title || "Untitled",
        slug: p.published?.slug || p.draft.slug,
        status: postStatus(p),
        publishedAt: p.publishedAt,
      };
    })
    .sort((a, b) => b.views - a.views || (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));

  const totals = sum(inRange, comments, span ? from : "", today);
  if (range === "all") {
    const scope = postId ? rows.filter((r) => r.id === postId) : rows;
    totals.views = Math.max(totals.views, scope.reduce((s, r) => s + r.views, 0));
    totals.likes = scope.reduce((s, r) => s + r.likes, 0);
  }
  totals.likes = Math.max(0, totals.likes);
  const previous = span ? sum(inPrev, comments, prevFrom, prevTo) : null;

  // Daily series (every day in range, zero-filled).
  const byDay = new Map<string, DayPoint>();
  for (let d = from; d <= today; d = addDays(d, 1)) byDay.set(d, { day: d, views: 0, reads: 0, fullReads: 0 });
  for (const r of inRange) {
    const p = byDay.get(r.day);
    if (!p) continue;
    if (r.metric === "view") p.views += r.n;
    else if (r.metric === "read") p.reads += r.n;
    else if (r.metric === "full_read") p.fullReads += r.n;
  }

  // RSS readers over the last week: hosted readers report their own subscriber counts; every
  // other distinct client (desktop/mobile apps, self-hosted readers) counts as one reader.
  const apps = new Map<string, { readers: number; hosted: boolean }>();
  const svcMax = new Map<string, { agent: string; n: number }>();
  const direct = new Map<string, string>();
  for (const f of feed) {
    if (f.subscribers > 0) {
      const prev = svcMax.get(f.client);
      if (!prev || f.subscribers > prev.n) svcMax.set(f.client, { agent: f.agent, n: f.subscribers });
    } else direct.set(f.client, f.agent);
  }
  for (const { agent, n } of svcMax.values()) {
    const a = apps.get(agent) ?? { readers: 0, hosted: true };
    a.readers += n;
    apps.set(agent, a);
  }
  for (const agent of direct.values()) {
    const a = apps.get(agent) ?? { readers: 0, hosted: false };
    a.readers += 1;
    apps.set(agent, a);
  }
  const rssApps = [...apps.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.readers - a.readers);
  const siteRows = metrics.filter((r) => r.day >= from);

  return {
    range,
    from,
    to: today,
    timeZone: TIME_ZONE,
    trackingSince,
    postId,
    totals,
    previous,
    series: [...byDay.values()],
    posts: rows,
    sources: rank(inRange, "source"),
    countries: rank(inRange, "country"),
    devices: rank(inRange, "device"),
    newsletter: { configured: newsletterConfigured(), stats: nl, signupsBySource: rank(inRange, "subscribe") },
    rss: {
      readers: rssApps.reduce((s, a) => s + a.readers, 0),
      apps: rssApps,
      fetches: siteRows.filter((r) => r.metric === "rss_fetch").reduce((s, r) => s + r.n, 0),
      windowDays: RSS_WINDOW_DAYS,
    },
  };
}
