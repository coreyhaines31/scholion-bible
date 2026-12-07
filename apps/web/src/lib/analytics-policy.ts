export function analyticsPath(path: string) {
  if (
    ["/", "/bible", "/strongs", "/explore", "/about", "/credits"].includes(path)
  )
    return path;
  return /^\/bible\/(bsb|web|kjv)(\/[a-z0-9-]+(\/[1-9]\d*)?)?$/.test(path) ||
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
