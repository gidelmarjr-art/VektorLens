import path from "node:path";
import type { NextConfig } from "next";

// a raiz do projeto: é dela que saem backend/ e node_modules/
const raiz = path.resolve(import.meta.dirname, "..");

const config: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: raiz },
  outputFileTracingRoot: raiz,
  serverExternalPackages: ["pg"],
  images: { formats: ["image/avif", "image/webp"], deviceSizes: [420, 768, 1080, 1440, 1920, 2400], qualities: [75, 82] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        ],
      },
      { source: "/montagem/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/modelos/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
    ];
  },
};
export default config;
