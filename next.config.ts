import type { NextConfig } from "next";

const security = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: security }];
  },
  async redirects() {
    // ADR-0002 domain map: legacy and secondary hosts 308 to the matching nectarlabs.io path.
    const host = (h: string) => [{ type: "host" as const, value: h }];
    const toApex = (h: string, dest = "https://nectarlabs.io/:path*") => ({ source: "/:path*", has: host(h), destination: dest, permanent: true });
    return [
      toApex("www.nectarlabs.io"),
      toApex("app.nectarlabs.io"),
      toApex("docs.nectarlabs.io", "https://nectarlabs.io/docs/:path*"),
      toApex("status.nectarlabs.io", "https://nectarlabs.io/status"),
      toApex("nectarnetwork.fun"),
      toApex("www.nectarnetwork.fun"),
      toApex("docs.nectarnetwork.fun", "https://nectarlabs.io/docs/:path*"),
      toApex("nectar.monster"),
      toApex("testnet.nectar.monster", "https://testnet.nectarlabs.io/:path*"),
      toApex("docs.nectar.monster", "https://nectarlabs.io/docs/:path*"),
      toApex("nectarn.fun"),
      { source: "/app", destination: "/", permanent: true },
      { source: "/vaults", destination: "/", permanent: true },
      { source: "/senior", destination: "/vault/senior", permanent: true },
      { source: "/junior", destination: "/vault/junior", permanent: true },
    ];
  },
};

export default config;
