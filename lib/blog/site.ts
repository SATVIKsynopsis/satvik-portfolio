import { profile, socials } from "@/lib/portfolio";

export const site = {
  url: (process.env.NEXT_PUBLIC_SITE_URL || profile.siteUrl || "https://satvikcode.com").replace(/\/$/, ""),
  author: profile.name,
  authorRole: profile.role,
  authorAvatar: profile.avatar.light,
  twitterHandle: socials.x ? `@${socials.x.split("/").pop()}` : undefined,
};

export const blog = {
  name: "Notes",
  title: `Notes — ${profile.name}`,
  description:
    "Long-form writing on compilers, rustc internals, systems programming and the craft of building software close to the machine.",
  pageSize: 9,
};

export const absoluteUrl = (path: string) => (/^https?:\/\//.test(path) ? path : `${site.url}${path.startsWith("/") ? "" : "/"}${path}`);
export const postUrl = (slug: string) => `/blog/${slug}`;
