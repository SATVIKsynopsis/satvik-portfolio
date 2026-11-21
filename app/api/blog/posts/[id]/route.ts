import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/blog/api";
import { requireLivePost, toPublicComment, visitorHash } from "@/lib/blog/engagement";
import { getStore } from "@/lib/blog/store";
import type { Engagement } from "@/lib/blog/types";

export const dynamic = "force-dynamic";
type Ctx = { params: { id: string } };

/** Public engagement for a live article: counts, whether this reader liked it, approved comments. */
export async function GET(_req: Request, { params }: Ctx) {
  try {
    await requireLivePost(params.id);
    const store = getStore();
    const [counts, comments] = await Promise.all([
      store.getCounts(params.id, visitorHash()),
      store.listComments({ postId: params.id, status: "approved" }),
    ]);
    const body: Engagement = { ...counts, comments: comments.map(toPublicComment) };
    return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return errorResponse(e);
  }
}
