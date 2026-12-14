import { NextResponse } from "next/server";
import { country, deviceType, referrerSource, track } from "@/lib/blog/analytics";
import { errorResponse, HttpError, readJson } from "@/lib/blog/api";
import { assertSameOrigin, clientIpHash, isBot } from "@/lib/blog/engagement";
import { getPublishedPostsSafe } from "@/lib/blog/posts";
import { rateLimited, throttled } from "@/lib/blog/throttle";
import type { MetricBump } from "@/lib/blog/types";
import { applyFilters, NO_FILTERS } from "@/lib/resources/filter";
import { CLICK_PLACES, METRIC } from "@/lib/resources/metrics";
import { getLibrary } from "@/lib/resources/public";

const str = (v: unknown) => (typeof v === "string" ? v : "");

/**
 * Public counter for the resource library. The client sends each event once per browser per day;
 * ids are checked against what's published, so only real resources and articles can be counted.
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = (await readJson(req, 2000)) as Record<string, unknown>;
    if (isBot()) return NextResponse.json({ counted: false });
    const ip = clientIpHash();
    const { key, bumps } = await toBumps(body);
    if (throttled(`lib:${ip}:${key}`) || rateLimited(`lib:${ip}`, 60, 60_000)) return NextResponse.json({ counted: false });
    await track(bumps);
    return NextResponse.json({ counted: true });
  } catch (e) {
    return errorResponse(e);
  }
}

async function toBumps(body: Record<string, unknown>): Promise<{ key: string; bumps: MetricBump[] }> {
  const site = (metric: string, dim = ""): MetricBump => ({ postId: "", metric, dim });
  switch (body.event) {
    case "visit": {
      const cc = country();
      return {
        key: "visit",
        bumps: [site(METRIC.visit), site(METRIC.source, referrerSource(body.ref, body.utm)), site(METRIC.device, deviceType()), ...(cc ? [site(METRIC.country, cc)] : [])],
      };
    }
    case "open":
    case "click": {
      const id = str(body.id);
      if (!(await getLibrary()).resources.some((r) => r.id === id)) throw new HttpError(404, "Resource not found");
      if (body.event === "open") return { key: `open:${id}`, bumps: [{ postId: id, metric: METRIC.open }] };
      const from = str(body.from);
      if (!Object.keys(CLICK_PLACES).includes(from)) throw new HttpError(400, "Unknown link");
      return { key: `click:${id}`, bumps: [{ postId: id, metric: METRIC.click, dim: from }] };
    }
    case "post": {
      const slug = str(body.slug);
      if (!(await getPublishedPostsSafe()).some((p) => p.slug === slug)) throw new HttpError(404, "Article not found");
      return { key: `post:${slug}`, bumps: [site(METRIC.post, slug)] };
    }
    case "search": {
      const q = str(body.q).toLowerCase().replace(/\s+/g, " ").trim().slice(0, 60);
      if (q.length < 2) throw new HttpError(400, "Search is too short");
      const found = applyFilters((await getLibrary()).resources, { ...NO_FILTERS, q }).results.length;
      return { key: `search:${q}`, bumps: [site(METRIC.search, q), ...(found ? [] : [site(METRIC.noResults, q)])] };
    }
    default:
      throw new HttpError(400, "Unknown event");
  }
}
