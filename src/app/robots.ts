import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/stripe";

// Built on each request so the sitemap address uses the live SITE_URL (not the one at build time).
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/bag", "/checkout", "/order-status", "/wishlist", "/account"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
