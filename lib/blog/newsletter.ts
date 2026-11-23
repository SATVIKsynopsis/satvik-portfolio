import "server-only";

/**
 * Buttondown API client (https://docs.buttondown.com, OpenAPI: github.com/buttondown/openapi).
 * Auth: `Authorization: Token <key>`. The API version is pinned so response shapes can't
 * change under us; bump it deliberately after reading the changelog.
 */
const API = "https://api.buttondown.com/v1";
const API_VERSION = "2026-11-10";
const TIMEOUT_MS = 8000;

export const newsletterConfigured = () => !!process.env.BUTTONDOWN_API_KEY?.trim();

export type SubscribeResult =
  | { status: "pending" } // created; Buttondown emails a confirmation link (double opt-in)
  | { status: "already" } // already on the list (confirmed or awaiting confirmation)
  | { status: "invalid"; message: string }
  | { status: "rejected" } // blocked, suppressed (e.g. previously bounced) or flagged as spam
  | { status: "rate_limited" }
  | { status: "unavailable"; reason: string }; // not configured, auth failure, outage

// Codes from SubscriberInputValidationErrorCode in Buttondown's OpenAPI spec.
const ALREADY = new Set(["email_already_exists", "subscriber_already_exists"]);
const INVALID = new Set(["email_invalid", "email_empty"]);
const REJECTED = new Set(["email_blocked", "subscriber_blocked", "subscriber_suppressed", "ip_address_spammy"]);

function request(path: string, init: RequestInit = {}) {
  return fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Token ${process.env.BUTTONDOWN_API_KEY!.trim()}`,
      "X-API-Version": API_VERSION,
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
}

/**
 * Adds a subscriber. `type` is deliberately omitted so Buttondown keeps double opt-in: the
 * address stays "unactivated" until its owner clicks the confirmation email. The reader's real IP
 * is forwarded so Buttondown's spam firewall judges them, not our server's shared IP.
 */
export async function subscribe(input: { email: string; ip?: string; referrerUrl?: string; source: string; post?: string }): Promise<SubscribeResult> {
  if (!newsletterConfigured()) return { status: "unavailable", reason: "BUTTONDOWN_API_KEY is not set" };
  let res: Response;
  try {
    res = await request("/subscribers", {
      method: "POST",
      body: JSON.stringify({
        email_address: input.email,
        ...(input.ip && input.ip !== "local" ? { ip_address: input.ip } : {}),
        referrer_url: input.referrerUrl ?? "",
        utm_source: "satvikcode.com",
        utm_medium: input.source,
        metadata: { source: input.source, ...(input.post ? { post: input.post } : {}) },
      }),
    });
  } catch (e) {
    return { status: "unavailable", reason: `Buttondown unreachable: ${(e as Error).message}` };
  }

  if (res.status === 201 || res.status === 200) return { status: "pending" };
  const data = (await res.json().catch(() => ({}))) as { code?: string; detail?: string };
  const code = data.code ?? "";
  if (res.status === 429 || code === "rate_limited") return { status: "rate_limited" };
  if (ALREADY.has(code)) return { status: "already" };
  if (INVALID.has(code)) return { status: "invalid", message: "That email address doesn’t look right." };
  if (REJECTED.has(code)) return { status: "rejected" };
  return { status: "unavailable", reason: `Buttondown ${res.status} ${code} ${data.detail ?? ""}`.trim() };
}

export type NewsletterStats = { subscribers: number; unconfirmed: number } | { error: string };

/** Subscriber totals for Insights (list endpoint returns a total `count`; one request per type). */
export async function newsletterStats(): Promise<NewsletterStats | null> {
  if (!newsletterConfigured()) return null;
  try {
    const count = async (type: string) => {
      const res = await request(`/subscribers?type=${type}`);
      if (!res.ok) throw new Error(`Buttondown responded ${res.status}`);
      return Number(((await res.json()) as { count?: number }).count ?? 0);
    };
    const [subscribers, unconfirmed] = await Promise.all([count("regular"), count("unactivated")]);
    return { subscribers, unconfirmed };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

/** Pragmatic server-side check (Buttondown validates deliverability itself). */
export function normalizeEmail(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const email = v.trim();
  if (email.length < 6 || email.length > 254) return null;
  // local@domain.tld, no spaces, one @, a dot in the domain, sane TLD.
  if (!/^[^\s@"<>()[\],;:]+@[^\s@"<>()[\],;:]+\.[A-Za-z]{2,63}$/.test(email)) return null;
  const [local, domain] = email.split("@");
  if (local.length > 64 || domain.startsWith(".") || domain.includes("..") || local.startsWith(".") || local.endsWith(".")) return null;
  return `${local}@${domain.toLowerCase()}`;
}
