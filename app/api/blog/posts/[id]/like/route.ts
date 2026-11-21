import { NextResponse } from "next/server";
import { errorResponse, HttpError, readJson } from "@/lib/blog/api";
import { assertSameOrigin, ensureVisitor, isBot, requireLivePost } from "@/lib/blog/engagement";
import { getStore } from "@/lib/blog/store";

type Ctx = { params: { id: string } };

/** Sets this reader's like (idempotent: { liked: true | false }). */
export async function POST(req: Request, { params }: Ctx) {
  try {
    assertSameOrigin(req);
    if (isBot()) throw new HttpError(403, "Not allowed");
    await requireLivePost(params.id);
    const { liked } = (await readJson(req, 1000)) as { liked?: unknown };
    if (typeof liked !== "boolean") throw new HttpError(400, "Expected { liked: boolean }");
    const likes = await getStore().setLike(params.id, ensureVisitor(), liked);
    return NextResponse.json({ likes, liked });
  } catch (e) {
    return errorResponse(e);
  }
}
