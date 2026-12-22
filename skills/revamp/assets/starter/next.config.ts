import type { NextConfig } from "next";
import redirects from "./src/data/redirects.json";
import { site } from "./src/data/site";

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: { formats: ["image/avif", "image/webp"], qualities: [75, 85] },
  // Previews stay out of search results. Only the client's own domain should be found, and only once it is live.
  async headers() {
    const headers = [{ key: "X-Robots-Tag", value: "noindex" }];
    return site.status === "preview" ? [{ source: "/:path*", headers }] : [{ source: "/:path*", has: [{ type: "host", value: ".*\\.vercel\\.app" }], headers }];
  },
  // Keeps every address from the old site working. The list is src/data/redirects.json, as [old, new] pairs.
  async redirects() {
    return (redirects as [string, string][]).map(([source, destination]) => ({ source, destination, permanent: true }));
  },
};

export default nextConfig;
