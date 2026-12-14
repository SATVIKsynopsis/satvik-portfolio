"use client";

import { Analytics } from "@vercel/analytics/next";

/** Vercel Web Analytics for every public page. The admin is left out: those visits are only ever yours. */
export default function SiteAnalytics() {
  return <Analytics beforeSend={(e) => (new URL(e.url).pathname.startsWith("/blog/admin") ? null : e)} />;
}
