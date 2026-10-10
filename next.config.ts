import type { NextConfig } from "next";

/**
 * Origin the browser's `/api/v1/*` calls are proxied to.
 *
 * Read from the environment so deployment can repoint it without a code change;
 * the localhost default keeps `next dev` working with no `.env` at all. This is
 * a server-side value — it never reaches the client bundle.
 */
const API_PROXY_TARGET = process.env.API_PROXY_TARGET ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  /**
   * Proxy every browser API call to the backend from the same origin.
   *
   * The backend's `httpOnly` session cookies are scoped to the origin that set
   * them. Calling `http://localhost:4000` directly from the `:3000` page would be
   * cross-origin: the browser would refuse the cookie and every request would
   * preflight. Rewriting here means the browser only ever talks to `:3000`, the
   * `Set-Cookie` lands on `:3000`, and CORS never enters the picture.
   */
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${API_PROXY_TARGET}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
