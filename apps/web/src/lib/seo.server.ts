import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Metadata } from "next";
import { indexingEnabled, canonicalOrigin } from "./seo-policy";
export type SeoEntry = {
  path: string;
  family: string;
  title: string;
  description: string;
  parent: string | null;
  eligible: boolean;
  reason?: string;
  capabilities?: Record<string, boolean | number>;
  term?: { name: string; code: string };
};
export type SeoRegistry = {
  origin: string;
  sourceRevision: string;
  eligibleHash: string;
  families: string[];
  rows: SeoEntry[];
};
let registry:
  Promise<{ data: SeoRegistry; entries: Map<string, SeoEntry> }> | undefined;
export function getSeoRegistry() {
  registry ??= readFile(
    resolve(process.cwd(), "src/generated/seo-registry.json"),
    "utf8",
  ).then((text) => {
    const data = JSON.parse(text) as SeoRegistry;
    if (data.origin !== canonicalOrigin)
      throw new Error("Unexpected SEO canonical origin");
    return { data, entries: new Map(data.rows.map((row) => [row.path, row])) };
  });
  return registry;
}
export async function seoMetadata(path: string): Promise<Metadata> {
  const entry = (await getSeoRegistry()).entries.get(path);
  if (!entry) return { robots: { index: false, follow: true } };
  const url = `${canonicalOrigin}${path}`;
  return {
    title: path === "/" ? { absolute: entry.title } : entry.title,
    description: entry.description,
    alternates: { canonical: path },
    robots: { index: indexingEnabled && entry.eligible, follow: true },
    openGraph: {
      title: entry.title,
      description: entry.description,
      url,
      siteName: "Scholion Bible",
      type: "website",
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: "Scholion Bible — A closer reading.",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: entry.title,
      description: entry.description,
      images: ["/opengraph-image"],
    },
  };
}
