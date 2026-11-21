import { NextResponse } from "next/server";
import { adminRoute } from "@/lib/blog/api";
import { getStore } from "@/lib/blog/store";
import type { CommentStatus } from "@/lib/blog/types";

export const dynamic = "force-dynamic";
const STATUSES = new Set<CommentStatus>(["pending", "approved", "spam"]);

export const GET = adminRoute(async (req) => {
  const s = new URL(req.url).searchParams.get("status") as CommentStatus | null;
  const comments = await getStore().listComments({ status: s && STATUSES.has(s) ? s : undefined });
  return NextResponse.json({ comments });
});
