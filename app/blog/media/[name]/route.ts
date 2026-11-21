import { promises as fs } from "fs";
import path from "path";
import { LOCAL_UPLOAD_DIR } from "@/lib/blog/media";

// Serves uploads saved by the local-development storage backend.
const TYPES: Record<string, string> = {
  png: "image/png", jpg: "image/jpeg", webp: "image/webp", gif: "image/gif", avif: "image/avif",
  pdf: "application/pdf", zip: "application/zip", gz: "application/gzip", tar: "application/x-tar",
  json: "application/json", txt: "text/plain; charset=utf-8", md: "text/markdown; charset=utf-8", csv: "text/csv; charset=utf-8",
};

export async function GET(_req: Request, { params }: { params: { name: string } }) {
  const name = params.name;
  if (!/^[a-z0-9-]+\.[a-z0-9]+$/.test(name)) return new Response("Not found", { status: 404 });
  const ext = name.split(".").pop()!;
  try {
    const data = await fs.readFile(path.join(LOCAL_UPLOAD_DIR, name));
    const isImage = TYPES[ext]?.startsWith("image/");
    return new Response(data, {
      headers: {
        "Content-Type": TYPES[ext] ?? "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        ...(isImage ? {} : { "Content-Disposition": "attachment" }),
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
