import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { track } from "@/lib/blog/analytics";
import { errorResponse, readJson } from "@/lib/blog/api";
import { postStatus } from "@/lib/blog/content";
import { assertSameOrigin, clientIpHash } from "@/lib/blog/engagement";
import { normalizeEmail, subscribe } from "@/lib/blog/newsletter";
import { absoluteUrl, postUrl } from "@/lib/blog/site";
import { getStore } from "@/lib/blog/store";
import { rateLimited } from "@/lib/blog/throttle";

export const dynamic = "force-dynamic";

const SOURCES = new Set(["article", "home", "footer"]);
const reply = (status: number, body: Record<string, unknown>) => NextResponse.json(body, { status });

/**
 * Newsletter signup → Buttondown. The API key stays on the server.
 * Body: { email, source: "article" | "home" | "footer", postId?, company? (honeypot) }
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = (await readJson(req, 2000)) as { email?: unknown; source?: unknown; postId?: unknown; company?: unknown };

    // Honeypot: humans never see this field. Answer like a success so bots learn nothing.
    if (typeof body.company === "string" && body.company.trim()) return reply(201, { status: "pending" });

    const email = normalizeEmail(body.email);
    if (!email) return reply(422, { status: "invalid", error: "Please enter a valid email address." });

    if (rateLimited(`subscribe:${clientIpHash()}`, 5, 10 * 60_000)) {
      return reply(429, { status: "rate_limited", error: "Too many attempts. Please try again in a few minutes." });
    }

    const source = typeof body.source === "string" && SOURCES.has(body.source) ? body.source : "home";
    let postId = "";
    let slug = "";
    if (typeof body.postId === "string" && /^[0-9a-f-]{36}$/i.test(body.postId)) {
      const post = await getStore().get(body.postId).catch(() => null);
      if (post && postStatus(post) === "published" && post.published) {
        postId = post.id;
        slug = post.published.slug;
      }
    }

    const ip = headers().get("x-forwarded-for")?.split(",")[0]?.trim() || headers().get("x-real-ip") || undefined;
    const result = await subscribe({ email, ip, source, post: slug || undefined, referrerUrl: absoluteUrl(slug ? postUrl(slug) : "/blog") });

    switch (result.status) {
      case "pending":
        await track([{ postId, metric: "subscribe", dim: source }]);
        return reply(201, { status: "pending" });
      case "already":
        return reply(200, { status: "already" });
      case "invalid":
        return reply(422, { status: "invalid", error: result.message });
      case "rate_limited":
        return reply(429, { status: "rate_limited", error: "Too many attempts. Please try again in a few minutes." });
      case "rejected":
        return reply(400, { status: "error", error: "We couldn’t subscribe this address. If you think that’s a mistake, try another email." });
      case "unavailable":
        console.error(`[blog] newsletter signup failed: ${result.reason}`);
        return reply(503, { status: "error", error: "Signups aren’t working right now. Please try again later, or follow along via RSS." });
    }
  } catch (e) {
    return errorResponse(e);
  }
}
