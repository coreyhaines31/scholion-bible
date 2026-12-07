export function publisherNotice(notice: string) {
  try {
    const metadata = JSON.parse(notice) as Record<string, unknown>;
    if (
      !metadata ||
      typeof metadata !== "object" ||
      !("distributionlicense" in metadata)
    )
      return notice;
    return Object.entries(metadata)
      .filter(
        ([key, value]) =>
          typeof value === "string" &&
          (["description", "about"].includes(key) ||
            key.startsWith("copyright") ||
            key.startsWith("distribution")),
      )
      .map(([, value]) =>
        String(value)
          .replace(
            /<a\b[^>]*href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gis,
            "$2 ($1)",
          )
          .replace(/<[^>]+>/g, " ")
          .replace(/\\(?:par|line)\b\s?/g, "\n")
          .replace(/\\(?:qc|ql|qr|b0?|i0?)\b\s?/g, "")
          .replace(/&amp;/g, "&")
          .trim(),
      )
      .filter(Boolean)
      .join("\n\n");
  } catch {
    return notice;
  }
}
