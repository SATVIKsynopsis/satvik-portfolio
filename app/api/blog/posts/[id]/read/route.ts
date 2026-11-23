import { NextResponse } from "next/server";
import { track } from "@/lib/blog/analytics";
import { errorResponse, HttpError, readJson } from "@/lib/blog/api";
import { assertSameOrigin, clientIpHash, isBot, requireLivePost } from "@/lib/blog/engagement";
import { throttled } from "@/lib/blog/throttle";

type Ctx = { params: { id: string } };

/**
 * Reading milestones, sent at most once per article per browser per day:
 *  - "read": actually reading (time spent + scrolled into the article), not a bounce.
 *  - "full": reached the end having spent a plausible share of the reading time there.
 */
export async function POST(req: Request, { params }: Ctx) {
  try {
    assertSameOrigin(req);
    const { kind } = (await readJson(req, 500)) as { kind?: unknown };
    if (kind !== "read" && kind !== "full") throw new HttpError(400, "Expected { kind: 'read' | 'full' }");
    await requireLivePost(params.id);
    if (isBot() || throttled(`${kind}:${clientIpHash()}:${params.id}`)) return NextResponse.json({ counted: false });
    await track([{ postId: params.id, metric: kind === "read" ? "read" : "full_read" }]);
    return NextResponse.json({ counted: true });
  } catch (e) {
    return errorResponse(e);
  }
}
