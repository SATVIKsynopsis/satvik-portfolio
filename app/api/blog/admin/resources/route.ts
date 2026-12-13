import { NextResponse } from "next/server";
import { adminRoute, readJson } from "@/lib/blog/api";
import { createResource, parseStatus } from "@/lib/resources/service";

export const POST = adminRoute(async (req) => {
  const body = (await readJson(req, 100_000)) as { fields?: unknown; status?: unknown };
  const resource = await createResource(body.fields, parseStatus(body.status));
  return NextResponse.json({ resource }, { status: 201 });
});
