import { afterEach, expect, it, vi } from "vitest";

afterEach(() => vi.unstubAllEnvs());

async function imagePolicy(environment: string, siteId: string) {
  vi.stubEnv("VERCEL_ENV", environment);
  vi.stubEnv("NEXT_PUBLIC_FATHOM_SITE_ID", siteId);
  vi.resetModules();
  const config = (await import("../../next.config")).default;
  const rules = await config.headers!();
  const policy = rules
    .find((rule) => rule.source === "/:path*")!
    .headers.find((header) => header.key === "Content-Security-Policy")!.value;
  return policy
    .split(";")
    .map((directive) => directive.trim())
    .find((directive) => directive.startsWith("img-src "));
}

it("allows Fathom's image-based pageview transport for configured production", async () => {
  expect(await imagePolicy("production", "ABCDEFGH")).toBe(
    "img-src 'self' data: blob: https://cdn.usefathom.com",
  );
});

it.each(["preview", "development"])(
  "keeps external image transport disabled in %s",
  async (environment) => {
    expect(await imagePolicy(environment, "ABCDEFGH")).toBe(
      "img-src 'self' data: blob:",
    );
  },
);

it("keeps external image transport disabled without a valid site ID", async () => {
  expect(await imagePolicy("production", "")).toBe(
    "img-src 'self' data: blob:",
  );
});
