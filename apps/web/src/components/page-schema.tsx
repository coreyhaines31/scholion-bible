import { getSeoRegistry } from "@/lib/seo.server";
import { canonicalOrigin, safeJsonLd } from "@/lib/seo-policy";
export async function PageSchema({ path }: { path: string }) {
  const { entries } = await getSeoRegistry(),
    entry = entries.get(path);
  if (!entry) return null;
  const trail = [entry];
  let parent = entry.parent ? entries.get(entry.parent) : undefined;
  while (parent) {
    trail.unshift(parent);
    parent = parent.parent ? entries.get(parent.parent) : undefined;
  }
  const url = `${canonicalOrigin}${path}`,
    term = /^\/strongs\/[gh]\d+$/.test(path);
  const graph: Record<string, unknown>[] = [
    {
      "@type": "WebSite",
      "@id": `${canonicalOrigin}/#site`,
      name: "Scholion Bible",
      url: `${canonicalOrigin}/`,
      inLanguage: "en",
    },
    {
      "@type":
        entry.family === "site-hubs" && path !== "/"
          ? "CollectionPage"
          : "WebPage",
      "@id": `${url}#page`,
      name: entry.title,
      description: entry.description,
      url,
      inLanguage: "en",
      isPartOf: { "@id": `${canonicalOrigin}/#site` },
      breadcrumb: { "@id": `${url}#breadcrumbs` },
      ...(term ? { mainEntity: { "@id": `${url}#term` } } : {}),
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumbs`,
      itemListElement: trail.map((row, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: row.title,
        item: `${canonicalOrigin}${row.path}`,
      })),
    },
  ];
  if (term)
    graph.push({
      "@type": "DefinedTerm",
      "@id": `${url}#term`,
      name: entry.title.split(" · ").slice(1).join(" · "),
      termCode: path.split("/").pop()!.toUpperCase(),
      description: entry.description,
      url,
      inDefinedTermSet: {
        "@type": "DefinedTermSet",
        name: "STEP Bible TBESG and TBESH",
        url: "https://www.stepbible.org/",
      },
    });
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: safeJsonLd({
          "@context": "https://schema.org",
          "@graph": graph,
        }),
      }}
    />
  );
}
