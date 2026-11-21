import "server-only";
import { createHash, randomUUID } from "crypto";
import { cookies, headers } from "next/headers";
import { postStatus, safeUrl } from "./content";
import { HttpError } from "./api";
import { SESSION_COOKIE, verifySessionToken } from "./auth";
import { site } from "./site";
import { getStore } from "./store";
import type { CommentRecord, PublicComment } from "./types";
import { ValidationError } from "./validate";

export const VISITOR_COOKIE = "blog_visitor";
const VISITOR_MAX_AGE = 60 * 60 * 24 * 365;

const COMMENT_LIMITS = { name: 60, email: 200, website: 300, body: 3000 };
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 3;
const MIN_FILL_MS = 2500;

const salt = () => process.env.BLOG_SESSION_SECRET || process.env.ADMIN_PASSWORD || "blog-dev-salt";
/** Salted hash so raw IPs and visitor ids are never stored. */
const hash = (kind: string, v: string) => createHash("sha256").update(`${kind}:${salt()}:${v}`).digest("hex").slice(0, 40);

const BOT_UA = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|curl|wget|python-requests|httpclient|axios|node-fetch/i;
export const isBot = () => BOT_UA.test(headers().get("user-agent") ?? "") || !headers().get("user-agent");

export function clientIpHash() {
  const ip = headers().get("x-forwarded-for")?.split(",")[0]?.trim() || headers().get("x-real-ip") || "local";
  return hash("ip", ip);
}

/** Anonymous per-browser id (random, httpOnly). Returns its hash, or null if the browser has none yet. */
export function visitorHash(): string | null {
  const v = cookies().get(VISITOR_COOKIE)?.value;
  return v && /^[0-9a-f-]{36}$/.test(v) ? hash("visitor", v) : null;
}

/** Ensures the visitor cookie exists (call from a route handler) and returns its hash. */
export function ensureVisitor(): string {
  let v = cookies().get(VISITOR_COOKIE)?.value;
  if (!v || !/^[0-9a-f-]{36}$/.test(v)) {
    v = randomUUID();
    cookies().set(VISITOR_COOKIE, v, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: VISITOR_MAX_AGE });
  }
  return hash("visitor", v);
}

export async function isAdmin() {
  return verifySessionToken(cookies().get(SESSION_COOKIE)?.value);
}

/** Engagement only exists for live articles. */
export async function requireLivePost(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new HttpError(404, "Article not found");
  const post = await getStore().get(id);
  if (!post || postStatus(post) !== "published") throw new HttpError(404, "Article not found");
  return post;
}

/** Simple same-origin check for public write endpoints (blocks cross-site form posts). */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) throw new HttpError(403, "Cross-origin request rejected");
}

export const toPublicComment = ({ id, parentId, name, website, body, isAuthor, createdAt }: CommentRecord): PublicComment => ({
  id,
  parentId,
  name,
  website,
  body,
  isAuthor,
  createdAt,
});

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export type CommentInput = { name?: unknown; email?: unknown; website?: unknown; body?: unknown; parentId?: unknown; company?: unknown; startedAt?: unknown };

/**
 * Validates and stores a reader comment. Returns `null` when the submission was silently
 * discarded as a bot (honeypot filled or submitted implausibly fast), so bots get no signal.
 */
export async function submitComment(postId: string, input: CommentInput): Promise<CommentRecord | null> {
  const admin = await isAdmin();

  // Bot traps: hidden "company" field and a minimum time to fill the form.
  const started = Number(input.startedAt);
  if (!admin && (str(input.company) || (Number.isFinite(started) && Date.now() - started < MIN_FILL_MS))) return null;

  const issues: Record<string, string> = {};
  const name = str(input.name).slice(0, COMMENT_LIMITS.name) || (admin ? site.author : "");
  if (!name) issues.name = "Please add your name";

  const email = str(input.email).slice(0, COMMENT_LIMITS.email);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) issues.email = "That email doesn’t look right";

  const rawSite = str(input.website).slice(0, COMMENT_LIMITS.website);
  const website = rawSite ? safeUrl(/^https?:\/\//i.test(rawSite) ? rawSite : `https://${rawSite}`, { relative: false, mailto: false }) ?? "" : "";
  if (rawSite && !website) issues.website = "Enter a valid website URL";

  const body = str(input.body).replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n");
  if (body.length < 2) issues.body = "Write a comment first";
  if (body.length > COMMENT_LIMITS.body) issues.body = `Comments are limited to ${COMMENT_LIMITS.body} characters`;

  if (Object.keys(issues).length) throw new ValidationError(issues);

  const store = getStore();
  const ipHash = clientIpHash();
  if (!admin && (await store.countCommentsSince(ipHash, new Date(Date.now() - RATE_WINDOW_MS).toISOString())) >= RATE_MAX) {
    throw new HttpError(429, "You’re commenting a little fast. Please try again in a few minutes.");
  }

  // Replies are one level deep and only to approved comments on the same article.
  let parentId: string | null = null;
  if (typeof input.parentId === "string" && input.parentId) {
    const parent = await store.getComment(input.parentId);
    if (!parent || parent.postId !== postId || parent.status !== "approved") throw new HttpError(400, "That comment can’t be replied to");
    parentId = parent.parentId ?? parent.id;
  }

  const links = (body.match(/https?:\/\//gi) ?? []).length;
  return store.createComment({
    id: randomUUID(),
    postId,
    parentId,
    name,
    email,
    website,
    body,
    // Comments publish immediately; link-heavy ones are held as spam for you to review.
    status: !admin && links > 3 ? "spam" : "approved",
    isAuthor: admin,
    ipHash,
    createdAt: new Date().toISOString(),
  });
}
