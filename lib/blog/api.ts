import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "./auth";
import { ConflictError, NotFoundError } from "./store";
import { toAdminRow } from "./service";
import { ValidationError } from "./validate";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/**
 * Second line of defence behind middleware: every admin handler re-checks the session,
 * and mutating requests must come from our own origin (blocks CSRF even if a browser
 * ignores SameSite).
 */
export async function requireAdmin(req: Request) {
  const ok = await verifySessionToken(cookies().get(SESSION_COOKIE)?.value);
  if (!ok) throw new HttpError(401, "Not signed in");
  if (req.method !== "GET" && req.method !== "HEAD") {
    const origin = req.headers.get("origin");
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    if (!origin || !host || new URL(origin).host !== host) throw new HttpError(403, "Cross-origin request rejected");
  }
}

export async function readJson(req: Request, maxBytes = 3_000_000): Promise<unknown> {
  const text = await req.text();
  if (text.length > maxBytes) throw new HttpError(413, "Request body too large");
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new HttpError(400, "Malformed JSON");
  }
}

/** Wraps a route handler with auth and uniform error responses. */
export function adminRoute<C>(handler: (req: Request, ctx: C) => Promise<Response>) {
  return async (req: Request, ctx: C) => {
    try {
      await requireAdmin(req);
      return await handler(req, ctx);
    } catch (e) {
      return errorResponse(e);
    }
  };
}

export function errorResponse(e: unknown) {
  if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
  if (e instanceof ValidationError) return NextResponse.json({ error: e.message, issues: e.issues }, { status: 422 });
  if (e instanceof NotFoundError) return NextResponse.json({ error: e.message }, { status: 404 });
  if (e instanceof ConflictError)
    return NextResponse.json({ error: e.message, current: { post: e.current, row: toAdminRow(e.current) } }, { status: 409 });
  console.error("[blog api]", e);
  return NextResponse.json({ error: "Something went wrong on the server" }, { status: 500 });
}
