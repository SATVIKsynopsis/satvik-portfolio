import { NextResponse } from "next/server";
import { adminRoute, HttpError, readJson } from "@/lib/blog/api";
import { getStore } from "@/lib/blog/store";
import type { CommentStatus } from "@/lib/blog/types";

type Ctx = { params: { commentId: string } };
const STATUSES = new Set<CommentStatus>(["pending", "approved", "spam"]);

export const PATCH = adminRoute<Ctx>(async (req, { params }) => {
  const { status } = (await readJson(req, 1000)) as { status?: CommentStatus };
  if (!status || !STATUSES.has(status)) throw new HttpError(400, "Invalid status");
  return NextResponse.json({ comment: await getStore().setCommentStatus(params.commentId, status) });
});

export const DELETE = adminRoute<Ctx>(async (_req, { params }) => {
  await getStore().deleteComment(params.commentId);
  return NextResponse.json({ ok: true });
});
