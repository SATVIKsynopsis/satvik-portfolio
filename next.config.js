/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Loaded from node_modules at runtime instead of bundled (native ESM driver).
    serverComponentsExternalPackages: ["postgres"],
  },
  async redirects() {
    // Short aliases for the blog admin (still protected by the same login).
    return [
      { source: "/admin", destination: "/blog/admin", permanent: false },
      { source: "/admin/insights", destination: "/blog/admin/insights", permanent: false },
    ];
  },
  images: {
    // Blog uploads (Vercel Blob). Keep in sync with isOptimizableImage() in components/blog/renderer/ArticleContent.tsx.
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
};

module.exports = nextConfig;
