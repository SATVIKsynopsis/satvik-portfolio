// Turns a pasted URL into a known, trusted iframe source. The renderer recomputes the iframe
// src from the stored URL every time, so a tampered document can't smuggle in arbitrary frames.

export type ResolvedEmbed = {
  provider: "youtube" | "vimeo" | "codepen" | "codesandbox" | "stackblitz" | "loom" | "figma";
  label: string;
  src: string;
  /** width / height */
  aspect: number;
};

const ytTime = (t: string | null) => {
  if (!t) return 0;
  const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  if (!m) return 0;
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
};

export function resolveEmbed(raw: string): ResolvedEmbed | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.replace(/^www\.|^m\./, "");
  const id = (s: string | undefined | null) => (s && /^[\w-]{3,64}$/.test(s) ? s : null);

  if (host === "youtube.com" || host === "youtu.be" || host === "youtube-nocookie.com") {
    let vid: string | null = null;
    if (host === "youtu.be") vid = id(u.pathname.slice(1));
    else if (u.pathname === "/watch") vid = id(u.searchParams.get("v"));
    else {
      const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/);
      vid = id(m?.[1]);
    }
    if (!vid) return null;
    const start = ytTime(u.searchParams.get("t") ?? u.searchParams.get("start"));
    return {
      provider: "youtube",
      label: "YouTube",
      src: `https://www.youtube-nocookie.com/embed/${vid}${start ? `?start=${start}` : ""}`,
      aspect: 16 / 9,
    };
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const m = u.pathname.match(/(\d{5,})/);
    return m ? { provider: "vimeo", label: "Vimeo", src: `https://player.vimeo.com/video/${m[1]}`, aspect: 16 / 9 } : null;
  }
  if (host === "codepen.io") {
    const m = u.pathname.match(/^\/([\w-]+)\/(?:pen|embed)\/([\w-]+)/);
    return m
      ? { provider: "codepen", label: "CodePen", src: `https://codepen.io/${m[1]}/embed/${m[2]}?default-tab=result`, aspect: 4 / 3 }
      : null;
  }
  if (host === "codesandbox.io") {
    const m = u.pathname.match(/^\/(?:s|embed|p\/sandbox)\/([\w-]+)/);
    return m ? { provider: "codesandbox", label: "CodeSandbox", src: `https://codesandbox.io/embed/${m[1]}`, aspect: 4 / 3 } : null;
  }
  if (host === "stackblitz.com") {
    const m = u.pathname.match(/^\/edit\/([\w-]+)/);
    return m ? { provider: "stackblitz", label: "StackBlitz", src: `https://stackblitz.com/edit/${m[1]}?embed=1`, aspect: 4 / 3 } : null;
  }
  if (host === "loom.com") {
    const m = u.pathname.match(/^\/(?:share|embed)\/([\w-]+)/);
    return m ? { provider: "loom", label: "Loom", src: `https://www.loom.com/embed/${m[1]}`, aspect: 16 / 9 } : null;
  }
  if (host === "figma.com") {
    if (!/^\/(file|design|proto|board)\//.test(u.pathname)) return null;
    return {
      provider: "figma",
      label: "Figma",
      src: `https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(u.toString())}`,
      aspect: 16 / 10,
    };
  }
  return null;
}

export const EMBED_PROVIDERS = "YouTube, Vimeo, CodePen, CodeSandbox, StackBlitz, Loom, Figma";
