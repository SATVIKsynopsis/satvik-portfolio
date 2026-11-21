"use client";

export type Uploaded = { url: string; name: string; size: number; mimeType: string; width?: number; height?: number };

export const MAX_UPLOAD_MB = 4;
export const IMAGE_ACCEPT = "image/png,image/jpeg,image/webp,image/gif,image/avif";

async function imageSize(file: File): Promise<{ width: number; height: number } | null> {
  try {
    const bmp = await createImageBitmap(file);
    const out = { width: bmp.width, height: bmp.height };
    bmp.close();
    return out;
  } catch {
    return null;
  }
}

export async function uploadFile(file: File, kind: "image" | "file" = "image"): Promise<Uploaded> {
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) throw new Error(`“${file.name}” is larger than ${MAX_UPLOAD_MB} MB`);
  const body = new FormData();
  body.set("file", file);
  body.set("kind", kind);
  const [res, dims] = await Promise.all([fetch("/api/blog/admin/upload", { method: "POST", body }), kind === "image" ? imageSize(file) : null]);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Upload failed (${res.status})`);
  return { ...(json as Uploaded), ...(dims ?? {}) };
}

/** Opens the native file picker. */
export function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.addEventListener("cancel", () => resolve(null));
    input.click();
  });
}
