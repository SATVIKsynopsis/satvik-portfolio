import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/blog/api";
import { assertSameOrigin, clientIpHash, isBot, requireLivePost } from "@/lib/blog/engagement";
import { getStore } from "@/lib/blog/store";

type Ctx = { params: { id: string } };

// The client already de-duplicates to one view per article per day; this throttle just
// stops a single address from inflating counts by hammering the endpoint.
const recent = new Map<string, number>();
const THROTTLE_MS = 60_000;

export async function POST(req: Request, { params }: Ctx) {
  try {
    assertSameOrigin(req);
    await requireLivePost(params.id);
    const store = getStore();
    const key = `${clientIpHash()}:${params.id}`;
    const now = Date.now();
    if (isBot() || (recent.get(key) ?? 0) > now - THROTTLE_MS) {
      const { views } = await store.getCounts(params.id, null);
      return NextResponse.json({ views, counted: false });
    }
    recent.set(key, now);
    if (recent.size > 10_000) for (const [k, t] of recent) if (t < now - THROTTLE_MS) recent.delete(k);
    return NextResponse.json({ views: await store.addView(params.id), counted: true });
  } catch (e) {
    return errorResponse(e);
  }
}
