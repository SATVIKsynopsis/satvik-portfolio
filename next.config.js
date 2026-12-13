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
      { source: "/admin/resources", destination: "/blog/admin/resources", permanent: false },
    ];
  },
  images: {
    // Blog uploads (Vercel Blob). Keep in sync with isOptimizableImage() in lib/blog/content.ts.
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
};

module.exports = nextConfig;
