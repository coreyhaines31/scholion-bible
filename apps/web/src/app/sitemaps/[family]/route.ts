import { getSeoRegistry } from "@/lib/seo.server";
import { canonicalOrigin, indexingEnabled, xmlEscape } from "@/lib/seo-policy";
export const dynamic = "force-static";
export async function generateStaticParams() {
  return (await getSeoRegistry()).data.families.map((family) => ({
    family: `${family}.xml`,
  }));
}
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ family: string }> },
) {
  const { family } = await params,
    { data } = await getSeoRegistry(),
    key = family.replace(/\.xml$/, "");
  if (!data.families.includes(key) || family !== `${key}.xml`)
    return new Response("Unknown sitemap", { status: 404 });
  const rows = indexingEnabled
    ? data.rows.filter((row) => row.eligible && row.family === key)
    : [];
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rows.map((row) => `<url><loc>${xmlEscape(`${canonicalOrigin}${row.path}`)}</loc></url>`).join("")}</urlset>`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
}
