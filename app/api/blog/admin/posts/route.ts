import { NextResponse } from "next/server";
import { adminRoute, readJson } from "@/lib/blog/api";
import { createPost, toAdminRow } from "@/lib/blog/service";
import { getStore } from "@/lib/blog/store";

export const dynamic = "force-dynamic";

export const GET = adminRoute(async () => {
  const posts = await getStore().list();
  return NextResponse.json({ posts: posts.map(toAdminRow) });
});

export const POST = adminRoute(async (req) => {
  const body = (await readJson(req)) as { fields?: unknown };
  const post = await createPost(body.fields);
  return NextResponse.json({ post }, { status: 201 });
});
