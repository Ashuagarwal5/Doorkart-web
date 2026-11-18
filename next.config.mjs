// Product photos are served by the store API (DOORKART_API_URL). When that URL is known at build time
// Next.js resizes and caches them (much smaller than the 860px originals); otherwise they load directly.
let apiHost = null;
try {
  const url = new URL(process.env.DOORKART_API_URL || "");
  if (["http:", "https:"].includes(url.protocol)) apiHost = url;
} catch {}

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: apiHost
    ? {
        remotePatterns: [
          {
            protocol: apiHost.protocol.replace(":", ""),
            hostname: apiHost.hostname,
            ...(apiHost.port ? { port: apiHost.port } : {}),
            pathname: "/uploads/**",
          },
        ],
      }
    : {},
  env: { NEXT_PUBLIC_REMOTE_IMAGES_OPTIMIZED: apiHost ? "1" : "" },
  experimental: {
    agentFeedback: true,
    agentUpgrade: "security",
  },
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
