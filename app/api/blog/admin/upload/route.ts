import { NextResponse } from "next/server";
import { adminRoute, HttpError } from "@/lib/blog/api";
import { storeUpload } from "@/lib/blog/media";

export const POST = adminRoute(async (req) => {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "No file received");
  const kind = form?.get("kind") === "file" ? "file" : "image";
  return NextResponse.json(await storeUpload(file, kind), { status: 201 });
});
