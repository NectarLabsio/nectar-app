import type { MetadataRoute } from "next";
import { docs } from "@/lib/docs";
export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://nectarlabs.io";
  const pages = ["", "/about", "/vault/senior", "/vault/junior", "/lines", "/operators", "/risk", "/security", "/governance", "/analytics", "/status", "/legal/terms", "/legal/privacy", "/legal/risk"];
  return [...pages, ...docs().map((d) => `/docs${d.slug ? "/" + d.slug : ""}`)].map((p) => ({ url: base + p }));
}
