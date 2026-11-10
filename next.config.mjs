import { allowRestrictedDevMetrics } from "./scripts/dev-memory.mjs";

allowRestrictedDevMetrics();

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

// GitHub Pages static export cannot host src/proxy.ts. Vercel is the target.
// GITHUB_PAGES is ignored so an old env does not flip the build back to `out/`.
if (process.env.GITHUB_PAGES === "true") {
  console.warn("[U*TTU] GITHUB_PAGES est ignoré : le proxy Comfy (src/proxy.ts) ne peut pas être exporté en site statique. Cible officielle : Vercel.");
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  allowedDevOrigins: ["terminal.local", "127.0.0.1", "localhost", "uttu-studio.test"],
  devIndicators: false,
  basePath,
  images: { formats: ["image/avif", "image/webp"] },
  transpilePackages: ["three", "maplibre-gl"],
  // The paid agent route reads the knowledge pack built by `npm run knowledge`.
  outputFileTracingIncludes: { "/studio-agent/chat": ["./public/agent/knowledge.json"] },
  async headers() {
    const week = [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }];
    // Static pictures and loops only. Page routes (/studio, /guide, /glossary) stay uncached.
    const media = ["/images/:path*", "/media/:path*", "/promptotheque/:path*", "/exemples/:path*", "/look/:path*", "/brand/:path*", "/og/:path*", "/draco/:path*"];
    return [
      { source: "/comfy-media-sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }, { key: "Service-Worker-Allowed", value: "/" }] },
      ...media.map(source => ({ source, headers: week })),
    ];
  },
};

export default nextConfig;
