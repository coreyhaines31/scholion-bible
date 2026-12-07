import { canonicalBible } from "./canonical";
export const analyticsPaths =
  "/,/bible,/bible/*,/strongs,/strongs/*,/explore,/about,/credits";
export function analyticsAllowed(privacy: {
  doNotTrack?: string | null;
  globalPrivacyControl?: boolean;
}) {
  return privacy.doNotTrack !== "1" && privacy.globalPrivacyControl !== true;
}
export function fathomPath(pathname: string, search: string) {
  return search ? null : analyticsPath(pathname);
}
export function analyticsPath(path: string) {
  if (
    ["/", "/bible", "/strongs", "/explore", "/about", "/credits"].includes(path)
  )
    return path;
  const parts = path.split("/");
  const bible =
    parts[1] === "bible" && parts.length <= 5
      ? canonicalBible(parts[2], parts[3], parts[4])
      : null;
  return bible?.path === path ||
    /^\/strongs\/(g[1-9]\d*|h[1-9]\d*|(greek|hebrew)\/[1-9]\d*)$/.test(path)
    ? path
    : null;
}
export function configuredAnalytics(
  environment: Record<string, string | undefined>,
) {
  const id = environment.NEXT_PUBLIC_FATHOM_SITE_ID;
  return environment.VERCEL_ENV === "production" &&
    /^[A-Z0-9]{7,16}$/i.test(id ?? "")
    ? id
    : undefined;
}
