export const canonicalOrigin = "https://scholionbible.com";
export function allowsIndexing(
  environment: Record<string, string | undefined>,
) {
  return (
    environment.VERCEL_ENV === "production" &&
    environment.SCHOLION_INDEXING === "enabled"
  );
}
export const indexingEnabled = allowsIndexing(process.env);
export function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
export function xmlEscape(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
