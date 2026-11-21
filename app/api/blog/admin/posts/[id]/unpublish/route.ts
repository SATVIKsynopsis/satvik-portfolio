import { NextResponse } from "next/server";
import { adminRoute } from "@/lib/blog/api";
import { unpublishPost } from "@/lib/blog/service";

type Ctx = { params: { id: string } };

export const POST = adminRoute<Ctx>(async (_req, { params }) => {
  const post = await unpublishPost(params.id);
  return NextResponse.json({ post });
});
