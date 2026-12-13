import { NextResponse } from "next/server";
import { adminRoute, readJson } from "@/lib/blog/api";
import { deleteResource, parseStatus, updateResource } from "@/lib/resources/service";

type Ctx = { params: { id: string } };

export const PATCH = adminRoute<Ctx>(async (req, { params }) => {
  const body = (await readJson(req, 100_000)) as { fields?: unknown; status?: unknown };
  const resource = await updateResource(params.id, { fields: body.fields, status: parseStatus(body.status) });
  return NextResponse.json({ resource });
});

export const DELETE = adminRoute<Ctx>(async (_req, { params }) => {
  await deleteResource(params.id);
  return NextResponse.json({ ok: true });
});
