import { NextResponse } from "next/server";
import { errorResponse, readJson } from "@/lib/blog/api";
import { assertSameOrigin, requireLivePost, submitComment, toPublicComment, type CommentInput } from "@/lib/blog/engagement";

type Ctx = { params: { id: string } };

export async function POST(req: Request, { params }: Ctx) {
  try {
    assertSameOrigin(req);
    await requireLivePost(params.id);
    const input = (await readJson(req, 20_000)) as CommentInput;
    const comment = await submitComment(params.id, input);
    // Discarded bots and spam get the same answer as a normal pending comment.
    if (!comment || comment.status !== "approved") return NextResponse.json({ status: "pending" }, { status: 202 });
    return NextResponse.json({ status: "approved", comment: toPublicComment(comment) }, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
