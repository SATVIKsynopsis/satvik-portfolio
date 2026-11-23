import { NextResponse } from "next/server";
import { country, deviceType, referrerSource, track } from "@/lib/blog/analytics";
import { errorResponse, readJson } from "@/lib/blog/api";
import { assertSameOrigin, clientIpHash, isBot, requireLivePost } from "@/lib/blog/engagement";
import { getStore } from "@/lib/blog/store";
import { throttled } from "@/lib/blog/throttle";

type Ctx = { params: { id: string } };

/**
 * Counts a view. The client already de-duplicates to one view per article per day; the
 * throttle just stops a single address from inflating counts by hammering the endpoint.
 * Body: { ref?: document.referrer, utm?: utm_source/ref query param } for the Sources breakdown.
 */
export async function POST(req: Request, { params }: Ctx) {
  try {
    assertSameOrigin(req);
    await requireLivePost(params.id);
    const body = (await readJson(req, 2000)) as { ref?: unknown; utm?: unknown };
    const store = getStore();
    if (isBot() || throttled(`view:${clientIpHash()}:${params.id}`)) {
      const { views } = await store.getCounts(params.id, null);
      return NextResponse.json({ views, counted: false });
    }
    const views = await store.addView(params.id);
    const cc = country();
    await track([
      { postId: params.id, metric: "view" },
      { postId: params.id, metric: "source", dim: referrerSource(body.ref, body.utm) },
      { postId: params.id, metric: "device", dim: deviceType() },
      ...(cc ? [{ postId: params.id, metric: "country", dim: cc }] : []),
    ]);
    return NextResponse.json({ views, counted: true });
  } catch (e) {
    return errorResponse(e);
  }
}
