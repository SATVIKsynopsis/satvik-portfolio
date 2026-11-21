import { NextResponse } from "next/server";
import { adminRoute } from "@/lib/blog/api";
import { duplicatePost } from "@/lib/blog/service";

type Ctx = { params: { id: string } };

export const POST = adminRoute<Ctx>(async (_req, { params }) => {
  const post = await duplicatePost(params.id);
  return NextResponse.json({ post }, { status: 201 });
});
