// Product photos are served by the store API (DOORKART_API_URL). When that URL is known at build time
// Next.js resizes and caches them (much smaller than the 860px originals); otherwise they load directly.
let apiHost = null;
try {
  const url = new URL(process.env.DOORKART_API_URL || "");
  if (["http:", "https:"].includes(url.protocol)) apiHost = url;
} catch {}

// A store API on this machine or the local network (development, or a self-hosted shop) resolves to a
// private IP, which Next.js 16 refuses to optimise by default. Allow it only for that one configured host
// (remotePatterns below still limits optimisation to its /uploads/** path).
const privateApi =
  !!apiHost &&
  /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\]$)/.test(apiHost.hostname);

// `next dev` only serves its dev resources (HMR, dev chunks) to localhost. Opening the site from a phone or
// another computer on the LAN (e.g. http://192.168.1.31:3001) left the page unhydrated: server HTML with
// loading skeletons that never resolved. ALLOWED_DEV_ORIGINS (comma-separated hostnames) overrides the
// default of private 192.168.x.x / 10.x.x.x addresses. Development only; production ignores it.
const allowedDevOrigins = (process.env.ALLOWED_DEV_ORIGINS || "192.168.*.*,10.*.*.*")
  .split(",")
  .map((v) => v.trim())
  .filter(Boolean);

// Security headers on every response. HSTS only when the site is served over HTTPS (SITE_URL), so local and
// LAN testing over plain HTTP keep working. A full script Content-Security-Policy with nonces is not set here:
// it would make every page render per request (no static shell); clickjacking and plugin/base-URL injection
// are covered by the directives below.
const https = (process.env.SITE_URL || "").startsWith("https://");
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  ...(https ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }] : []),
];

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
        ...(privateApi ? { dangerouslyAllowLocalIP: true } : {}),
      }
    : {},
  allowedDevOrigins,
  env: { NEXT_PUBLIC_REMOTE_IMAGES_OPTIMIZED: apiHost ? "1" : "" },
  experimental: {
    agentFeedback: true,
    agentUpgrade: "security",
  },
  output: "standalone",
  poweredByHeader: false,
  // Every product is prerendered, and the build pauses its backend requests (up to about a minute) to stay under the
  // catalogue rate limit (see backend() in src/lib/store-api.ts). Next lets a page take this long to generate, and a
  // "use cache" fill 90% of it, so a page whose requests wait through a pause still builds. Default: 60 seconds.
  staticPageGenerationTimeout: 180,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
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
