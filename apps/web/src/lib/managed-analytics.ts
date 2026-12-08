import { z } from "zod";
import { analyticsPath, analyticsPaths } from "./analytics-policy";
import { canonicalOrigin } from "./seo-policy";

export const tracerkitOrigin = "https://tracerkit.com";
export const headstreamOrigin = "https://in.headstream.app";
export const fathomScript = "https://cdn.usefathom.com/script.js";

export function managedAnalytics(env: Record<string, string | undefined>) {
  const tracerkit = env.NEXT_PUBLIC_TRACERKIT_KEY;
  const headstream = env.NEXT_PUBLIC_HEADSTREAM_KEY;
  const fathom = env.NEXT_PUBLIC_FATHOM_SITE_ID;
  return env.VERCEL_ENV === "production" &&
    /^tk_[A-Za-z0-9_-]{8,}$/.test(tracerkit ?? "") &&
    /^hs_[a-f0-9]{24}$/.test(headstream ?? "") &&
    /^[A-Z0-9]{7,16}$/i.test(fathom ?? "")
    ? { tracerkit: tracerkit!, headstream: headstream!, fathom: fathom! }
    : undefined;
}

export function publicAnalyticsUrl(raw: string) {
  try {
    const url = new URL(raw);
    const path = url.origin === canonicalOrigin && analyticsPath(url.pathname);
    return path ? `${canonicalOrigin}${path}` : null;
  } catch {
    return null;
  }
}

export function referringOrigin(raw: string) {
  try {
    const url = new URL(raw);
    return ["https:", "http:"].includes(url.protocol) ? url.origin : "";
  } catch {
    return "";
  }
}

const opaqueId = z.string().regex(/^[a-f0-9-]{16,64}$/i);
const timestamp = z.number().int().positive();
const collectorReceipt = z.object({
  via: z.literal("collector"),
  status: z.number().int().min(100).max(599).optional(),
});
const beacon = z.object({
  t: z.uuid(),
  k: z.enum(["loaded", "fired", "error"]),
  u: z.string().max(4096),
  s: opaqueId,
  ts: timestamp,
  e: z.enum(["pageview", "routechange"]).optional(),
  eid: opaqueId.optional(),
  m: z.unknown().optional(),
});
const touch = z.object({
  u: z.string().max(4096),
  r: z.string().max(4096),
  s: opaqueId,
  ts: timestamp,
});
const tracerkitBatch = z.object({
  k: z.string(),
  a: opaqueId.optional(),
  tk: z.string().max(512).optional(),
  b: z.array(z.unknown()).max(50),
  tc: touch.optional(),
  cs: z
    .object({
      ad: z.boolean().optional(),
      an: z.boolean().optional(),
      aud: z.boolean().optional(),
      ap: z.boolean().optional(),
    })
    .optional(),
});
const pageview = z.object({
  event_id: opaqueId,
  anonymous_id: opaqueId,
  session_id: opaqueId,
  type: z.literal("pageview"),
  ts: timestamp,
  url: z.string().max(4096),
  referrer: z.string().max(4096).default(""),
  ephemeral: z.boolean().optional(),
});
const headstreamBatch = z.object({
  key: z.string(),
  events: z.array(z.unknown()).max(50),
  automated: z.boolean().optional(),
});

export function safeTracerkitBatch(raw: unknown, key: string) {
  const parsed = tracerkitBatch.safeParse(raw);
  if (!parsed.success || parsed.data.k !== key) return null;
  const batch = parsed.data;
  const b = batch.b.flatMap((value) => {
    const result = beacon.safeParse(value);
    if (!result.success) return [];
    const { m, ...event } = result.data;
    const u = publicAnalyticsUrl(event.u);
    const receipt = collectorReceipt.safeParse(m);
    return u
      ? [{ ...event, u, ...(receipt.success ? { m: receipt.data } : {}) }]
      : [];
  });
  const u = batch.tc && publicAnalyticsUrl(batch.tc.u);
  const tc =
    u && batch.tc
      ? { ...batch.tc, u, r: referringOrigin(batch.tc.r) }
      : undefined;
  return b.length || tc ? { ...batch, b, tc, i: {} } : null;
}

export function safeHeadstreamBatch(raw: unknown, key: string) {
  const parsed = headstreamBatch.safeParse(raw);
  if (!parsed.success || parsed.data.key !== key) return null;
  const events = parsed.data.events.flatMap((value) => {
    const result = pageview.safeParse(value);
    if (!result.success) return [];
    const url = publicAnalyticsUrl(result.data.url);
    return url
      ? [
          {
            ...result.data,
            url,
            referrer: referringOrigin(result.data.referrer),
            name: "",
            properties: {},
          },
        ]
      : [];
  });
  return events.length ? { ...parsed.data, firstParty: true, events } : null;
}

const tagSchema = z.object({
  id: z.uuid(),
  kind: z.literal("script"),
  src: z.string(),
  consentCategory: z.enum(["none", "analytics"]),
  loadStrategy: z
    .enum(["beforeInteractive", "afterInteractive", "lazyOnload", "worker"])
    .default("afterInteractive"),
  placement: z.enum(["head", "body"]).default("head"),
  triggerType: z.enum(["pageload", "routechange"]).default("pageload"),
});

export function safeLoaderConfig(
  raw: unknown,
  keys: NonNullable<ReturnType<typeof managedAnalytics>>,
) {
  const parsed = z
    .object({
      ticket: z.string().max(512).optional(),
      ec: z.boolean().optional(),
      tags: z.array(z.unknown()).max(100),
    })
    .safeParse(raw);
  if (!parsed.success) return null;
  const tags = parsed.data.tags.flatMap((value) => {
    const result = tagSchema.safeParse(value);
    if (
      !result.success ||
      ![`${headstreamOrigin}/t.js`, fathomScript].includes(result.data.src)
    )
      return [];
    const attributes =
      result.data.src === fathomScript
        ? {
            "data-site": keys.fathom,
            "data-auto": "false",
            "data-honor-dnt": "true",
            "data-included-domains": new URL(canonicalOrigin).hostname,
          }
        : {
            "data-key": keys.headstream,
            "data-endpoint": "/api/analytics/headstream/collect",
            "data-include": analyticsPaths,
            "data-heatmaps": "off",
            "data-outbound": "off",
            "data-downloads": "off",
            "data-not-found": "off",
            "data-honor-gpc": "true",
          };
    return [{ ...result.data, attributes, proxied: false, triggerConfig: {} }];
  });
  return { v: 1, ticket: parsed.data.ticket, ec: parsed.data.ec, tags };
}
