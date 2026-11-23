import "server-only";

// Best-effort, per-instance throttle (serverless instances don't share memory). Good enough to
// stop one client hammering an endpoint; durable limits live in the database where they matter.
const seen = new Map<string, number>();

/** True if `key` was already seen within `ms`; otherwise records it and returns false. */
export function throttled(key: string, ms = 60_000) {
  const now = Date.now();
  if ((seen.get(key) ?? 0) > now - ms) return true;
  seen.set(key, now);
  if (seen.size > 20_000) for (const [k, t] of seen) if (t < now - ms) seen.delete(k);
  return false;
}

/** Sliding-window limit: at most `max` hits per `ms` for `key`. */
const windows = new Map<string, number[]>();
export function rateLimited(key: string, max: number, ms: number) {
  const now = Date.now();
  const hits = (windows.get(key) ?? []).filter((t) => t > now - ms);
  const limited = hits.length >= max;
  if (!limited) hits.push(now);
  windows.set(key, hits);
  if (windows.size > 20_000) for (const [k, ts] of windows) if (!ts.some((t) => t > now - ms)) windows.delete(k);
  return limited;
}
