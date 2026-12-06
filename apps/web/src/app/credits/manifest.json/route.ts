import { getSourceManifest } from "@/lib/sources.server";
export const dynamic = "force-static";
export async function GET() {
  return new Response(JSON.stringify(await getSourceManifest(), null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition":
        'attachment; filename="scholion-source-manifest.json"',
      "X-Robots-Tag": "noindex",
    },
  });
}
