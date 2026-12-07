import type { MetadataRoute } from "next";
import { canonicalOrigin, indexingEnabled } from "@/lib/seo-policy";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    ...(indexingEnabled ? { sitemap: `${canonicalOrigin}/sitemap.xml` } : {}),
  };
}
