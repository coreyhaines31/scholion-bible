import { getSeoRegistry } from "@/lib/seo.server";
import { canonicalOrigin, indexingEnabled } from "@/lib/seo-policy";
export const dynamic = "force-static";
export async function GET() {
  const { data } = await getSeoRegistry();
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${(indexingEnabled ? data.families : []).map((family) => `<sitemap><loc>${canonicalOrigin}/sitemaps/${family}.xml</loc></sitemap>`).join("")}</sitemapindex>`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
}
