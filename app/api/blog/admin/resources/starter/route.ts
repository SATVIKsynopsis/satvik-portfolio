import { NextResponse } from "next/server";
import { adminRoute, readJson } from "@/lib/blog/api";
import { importStarter, parseStatus } from "@/lib/resources/service";

export const POST = adminRoute(async (req) => {
  const body = (await readJson(req, 1_000)) as { status?: unknown };
  return NextResponse.json({ added: await importStarter(parseStatus(body.status) ?? "draft") }, { status: 201 });
});
