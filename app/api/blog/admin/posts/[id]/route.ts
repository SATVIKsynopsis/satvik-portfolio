import { NextResponse } from "next/server";
import { adminRoute, HttpError, readJson } from "@/lib/blog/api";
import { deletePost, saveDraft } from "@/lib/blog/service";
import { getStore } from "@/lib/blog/store";

export const dynamic = "force-dynamic";
type Ctx = { params: { id: string } };

export const GET = adminRoute<Ctx>(async (_req, { params }) => {
  const post = await getStore().get(params.id);
  if (!post) throw new HttpError(404, "Article not found");
  return NextResponse.json({ post });
});

export const PATCH = adminRoute<Ctx>(async (req, { params }) => {
  const body = (await readJson(req)) as { fields?: unknown; version?: unknown };
  const version = typeof body.version === "number" ? body.version : undefined;
  const { record, warnings } = await saveDraft(params.id, body.fields, version);
  return NextResponse.json({ post: record, warnings });
});

export const DELETE = adminRoute<Ctx>(async (_req, { params }) => {
  await deletePost(params.id);
  return NextResponse.json({ ok: true });
});
