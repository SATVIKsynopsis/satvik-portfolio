import "server-only";
import { createHash } from "crypto";
import { headers } from "next/headers";
import { site } from "./site";
import { getStore } from "./store";
import type { MetricBump } from "./types";

/**
 * Privacy-friendly analytics: only daily aggregate counters are stored (no per-visitor rows,
 * no raw IPs or user agents). Days are calendar days in BLOG_TIMEZONE (default UTC).
 */
export const TIME_ZONE = (() => {
  const tz = process.env.BLOG_TIMEZONE || "UTC";
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: tz });
    return tz;
  } catch {
    return "UTC";
  }
})();

const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
/** YYYY-MM-DD for the given instant in the blog's time zone. */
export const dayOf = (d: Date | number | string = Date.now()) => dayFmt.format(new Date(d));
/** Calendar arithmetic on YYYY-MM-DD strings. */
export const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Records counters; analytics must never break the request that triggered them. */
export async function track(bumps: MetricBump[], day = dayOf()) {
  try {
    await getStore().bumpMetrics(day, bumps);
  } catch (e) {
    console.error("[blog] analytics write failed", e);
  }
}

const siteHost = () => new URL(site.url).host.replace(/^www\./, "");

/**
 * Where a reader came from: an explicit `utm_source`/`ref` campaign tag wins, then the
 * referring host. "(direct)" = no referrer (typed URL, bookmark, many apps and email clients).
 */
export function referrerSource(referrer: unknown, campaign: unknown): string {
  const tag = typeof campaign === "string" ? campaign.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 40) : "";
  if (tag) return tag;
  if (typeof referrer !== "string" || !referrer) return "(direct)";
  try {
    const host = new URL(referrer).host.toLowerCase().replace(/^www\./, "");
    if (!host) return "(direct)";
    if (host === siteHost() || host === headers().get("host")?.replace(/^www\./, "")) return "(internal)";
    if (/^(.+\.)?google\./.test(host)) return "google";
    if (host === "t.co" || host === "x.com" || host === "twitter.com") return "x.com";
    if (host.endsWith("linkedin.com") || host === "lnkd.in") return "linkedin.com";
    if (host.endsWith("reddit.com")) return "reddit.com";
    if (host === "news.ycombinator.com") return "hacker news";
    return host.slice(0, 80);
  } catch {
    return "(direct)";
  }
}

export function deviceType(ua = headers().get("user-agent") ?? "") {
  if (/ipad|tablet|kindle|silk|(android(?!.*mobile))/i.test(ua)) return "tablet";
  if (/mobi|iphone|ipod|android.*mobile|windows phone/i.test(ua)) return "mobile";
  return "desktop";
}

/** Two-letter country from Vercel's edge (empty locally). */
export const country = () => (headers().get("x-vercel-ip-country") ?? "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2);

// ---------------- RSS readers ----------------

const SEARCH_CRAWLER = /googlebot|bingbot|yandex|baiduspider|duckduckbot|applebot|ahrefs|semrush|mj12bot|dotbot|petalbot|gptbot|claudebot|ccbot|bytespider|amazonbot|facebookexternalhit|slurp/i;

const KNOWN_READERS: [RegExp, string][] = [
  [/feedly/i, "Feedly"],
  [/inoreader/i, "Inoreader"],
  [/newsblur/i, "NewsBlur"],
  [/feedbin/i, "Feedbin"],
  [/theoldreader/i, "The Old Reader"],
  [/feedwrangler/i, "Feed Wrangler"],
  [/bazqux/i, "BazQux"],
  [/miniflux/i, "Miniflux"],
  [/freshrss/i, "FreshRSS"],
  [/tiny tiny rss|tt-rss/i, "Tiny Tiny RSS"],
  [/netnewswire/i, "NetNewsWire"],
  [/reeder/i, "Reeder"],
  [/readwise|reader\.readwise/i, "Readwise Reader"],
  [/feeder/i, "Feeder"],
  [/buttondown/i, "Buttondown"],
  [/blogtrottr/i, "Blogtrottr"],
  [/follow\.is|folo/i, "Folo"],
];

/**
 * Identifies one RSS client. Hosted readers fetch once for all their users and say how many in
 * the user agent ("Feedly/1.0 (…; 12 subscribers)"); those are keyed by service. Anything else
 * is one reader per address + app, hashed.
 */
export function classifyFeedClient(): { client: string; agent: string; subscribers: number } | null {
  const ua = headers().get("user-agent") ?? "";
  if (!ua || SEARCH_CRAWLER.test(ua)) return null;
  const subscribers = Number(/(\d+)\s+(?:subscribers?|readers?|users?)\b/i.exec(ua)?.[1] ?? 0);
  const known = KNOWN_READERS.find(([re]) => re.test(ua))?.[1];
  const agent = known ?? (/^([\w .-]{2,40}?)[/ (]/.exec(ua)?.[1]?.trim() || "Other");
  if (subscribers > 0) {
    // Feedbin/others include a per-feed id; keep separate feeds of the same service apart.
    const feedId = /feed-?id[:=]\s*(\w+)/i.exec(ua)?.[1] ?? "";
    return { client: `svc:${agent}:${feedId}`, agent, subscribers };
  }
  const ip = headers().get("x-forwarded-for")?.split(",")[0]?.trim() || headers().get("x-real-ip") || "local";
  const salt = process.env.BLOG_SESSION_SECRET || process.env.ADMIN_PASSWORD || "blog-dev-salt";
  const client = "c:" + createHash("sha256").update(`feed:${salt}:${ip}:${ua}`).digest("hex").slice(0, 24);
  return { client, agent: agent === "Mozilla" ? "Browser / other" : agent, subscribers: 0 };
}

export async function trackFeedFetch() {
  try {
    const c = classifyFeedClient();
    if (!c) return;
    const day = dayOf();
    await Promise.all([getStore().recordFeedFetch(day, c.client, c.agent, c.subscribers), getStore().bumpMetrics(day, [{ postId: "", metric: "rss_fetch" }])]);
  } catch (e) {
    console.error("[blog] feed analytics failed", e);
  }
}
