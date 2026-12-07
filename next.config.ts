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
    return [
      { source: "/app", destination: "/", permanent: true },
      { source: "/vaults", destination: "/", permanent: true },
      { source: "/senior", destination: "/vault/senior", permanent: true },
      { source: "/junior", destination: "/vault/junior", permanent: true },
    ];
  },
};

export default config;
