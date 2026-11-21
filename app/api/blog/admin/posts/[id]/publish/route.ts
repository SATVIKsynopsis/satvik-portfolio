import { NextResponse } from "next/server";
import { adminRoute, readJson } from "@/lib/blog/api";
import { publishPost } from "@/lib/blog/service";

type Ctx = { params: { id: string } };

export const POST = adminRoute<Ctx>(async (req, { params }) => {
  const body = (await readJson(req)) as { publishedAt?: unknown };
  const post = await publishPost(params.id, {
    publishedAt: typeof body.publishedAt === "string" ? body.publishedAt : null,
  });
  return NextResponse.json({ post });
});
