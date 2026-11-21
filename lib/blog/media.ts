import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { put } from "@vercel/blob";
import { slugify } from "./content";
import { LOCAL_DATA_DIR } from "./store/fs";
import { HttpError } from "./api";

// Vercel functions cap request bodies at 4.5 MB.
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export const IMAGE_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

// SVG and HTML are deliberately excluded: both can carry script.
export const FILE_TYPES: Record<string, string> = {
  ...IMAGE_TYPES,
  "application/pdf": "pdf",
  "application/zip": "zip",
  "application/gzip": "gz",
  "application/x-tar": "tar",
  "application/json": "json",
  "text/plain": "txt",
  "text/markdown": "md",
  "text/csv": "csv",
};

export const LOCAL_UPLOAD_DIR = path.join(LOCAL_DATA_DIR, "uploads");

const sniffImage = (b: Uint8Array): string | null => {
  const at = (i: number, ...bytes: number[]) => bytes.every((x, j) => b[i + j] === x);
  if (at(0, 0x89, 0x50, 0x4e, 0x47)) return "image/png";
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x47, 0x49, 0x46, 0x38)) return "image/gif";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  if (at(4, 0x66, 0x74, 0x79, 0x70) && (at(8, 0x61, 0x76, 0x69, 0x66) || at(8, 0x61, 0x76, 0x69, 0x73))) return "image/avif";
  return null;
};

export type UploadResult = { url: string; name: string; size: number; mimeType: string };

export const mediaMode = () => (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID ? "blob" : "local");

export async function storeUpload(file: File, kind: "image" | "file"): Promise<UploadResult> {
  if (!file.size) throw new HttpError(400, "The file is empty");
  if (file.size > MAX_UPLOAD_BYTES) throw new HttpError(413, `Files must be under ${MAX_UPLOAD_BYTES / 1024 / 1024} MB`);

  const bytes = new Uint8Array(await file.arrayBuffer());
  let type = file.type;
  if (kind === "image" || IMAGE_TYPES[type]) {
    const sniffed = sniffImage(bytes);
    if (!sniffed) throw new HttpError(415, "Only PNG, JPEG, WebP, GIF and AVIF images are supported");
    type = sniffed;
  }
  const ext = FILE_TYPES[type];
  if (!ext) throw new HttpError(415, `Unsupported file type${type ? ` (${type})` : ""}`);

  const base = slugify(file.name.replace(/\.[^.]+$/, ""), 60) || "file";
  const now = new Date();
  const key = `blog/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${base}.${ext}`;

  if (mediaMode() === "blob") {
    const blob = await put(key, Buffer.from(bytes), { access: "public", contentType: type, addRandomSuffix: true });
    return { url: blob.url, name: file.name, size: file.size, mimeType: type };
  }
  if (process.env.VERCEL) throw new HttpError(500, "BLOB_READ_WRITE_TOKEN is not configured");

  await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  const name = `${base}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  await fs.writeFile(path.join(LOCAL_UPLOAD_DIR, name), bytes);
  return { url: `/blog/media/${name}`, name: file.name, size: file.size, mimeType: type };
}
