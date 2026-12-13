import { NextResponse } from "next/server";
import { adminRoute, readJson } from "@/lib/blog/api";
import { saveTerms } from "@/lib/resources/service";

export const PUT = adminRoute(async (req) => {
  const body = (await readJson(req, 100_000)) as { kind?: unknown; terms?: unknown };
  return NextResponse.json({ terms: await saveTerms(body.kind, body.terms) });
});
