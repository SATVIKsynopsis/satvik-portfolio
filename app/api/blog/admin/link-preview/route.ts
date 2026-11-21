import { lookup } from "dns/promises";
import { isIP } from "net";
import { NextResponse } from "next/server";
import { adminRoute, HttpError, readJson } from "@/lib/blog/api";
import { safeUrl } from "@/lib/blog/content";

// Fetches Open Graph metadata for bookmark cards. Admin-only, and guarded against SSRF:
// every hop must resolve to a public address.

const isPrivate = (ip: string) => {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    return v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80") || v === "::" || v.startsWith("::ffff:");
  }
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
};

async function assertPublic(url: URL) {
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new HttpError(400, "Only http(s) links are supported");
  const addrs = await lookup(url.hostname, { all: true }).catch(() => []);
  if (!addrs.length || addrs.some((a) => isPrivate(a.address))) throw new HttpError(400, "That address can't be previewed");
}

const decode = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

function meta(html: string, ...names: string[]) {
  for (const n of names) {
    const re = new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]*>`, "i");
    const tag = html.match(re)?.[0];
    const content = tag?.match(/content=["']([^"']*)["']/i)?.[1];
    if (content) return decode(content);
  }
  return "";
}

export const POST = adminRoute(async (req) => {
  const { url: raw } = (await readJson(req, 4096)) as { url?: unknown };
  const start = safeUrl(raw, { relative: false, mailto: false });
  if (!start) throw new HttpError(400, "Enter a valid http(s) URL");

  let url = new URL(start);
  let res: Response | null = null;
  for (let hop = 0; hop < 4; hop++) {
    await assertPublic(url);
    res = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(6000),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; BlogLinkPreview/1.0)", Accept: "text/html" },
    });
    const loc = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && loc) url = new URL(loc, url);
    else break;
  }
  if (!res || !res.ok || !(res.headers.get("content-type") ?? "").includes("html")) {
    return NextResponse.json({ url: url.toString(), title: url.hostname, description: "", image: "", siteName: url.hostname });
  }

  const reader = res.body!.getReader();
  let html = "";
  const dec = new TextDecoder();
  while (html.length < 400_000) {
    const { done, value } = await reader.read();
    if (done) break;
    html += dec.decode(value, { stream: true });
    if (/<\/head>/i.test(html)) break;
  }
  reader.cancel().catch(() => {});

  const image = meta(html, "og:image", "twitter:image");
  const imageUrl = image ? safeUrl(new URL(image, url).toString(), { relative: false, mailto: false }) ?? "" : "";
  return NextResponse.json({
    url: start,
    title: (meta(html, "og:title", "twitter:title") || decode(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? "") || url.hostname).slice(0, 200),
    description: meta(html, "og:description", "description", "twitter:description").slice(0, 300),
    image: imageUrl,
    siteName: (meta(html, "og:site_name") || url.hostname.replace(/^www\./, "")).slice(0, 80),
  });
});
