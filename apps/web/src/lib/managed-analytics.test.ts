import { expect, it } from "vitest";
import { analyticsAllowed, fathomPath } from "./analytics-policy";
import {
  managedAnalytics,
  safeHeadstreamBatch,
  safeLoaderConfig,
  safeTracerkitBatch,
} from "./managed-analytics";

const env = {
  VERCEL_ENV: "production",
  NEXT_PUBLIC_TRACERKIT_KEY: "tk_test_key_123456",
  NEXT_PUBLIC_HEADSTREAM_KEY: `hs_${"a".repeat(24)}`,
  NEXT_PUBLIC_FATHOM_SITE_ID: "ABCDEFGH",
};
const keys = managedAnalytics(env)!;
const id = "aaaabbbb-cccc-4ddd-8eee-ffffffffffff";
const url =
  "https://scholionbible.com/bible/bsb/john/1?q=private&name=secret#notes-1";
const event = {
  event_id: id,
  anonymous_id: id,
  session_id: id,
  type: "pageview",
  ts: 1700000000000,
  url,
  referrer: "https://example.com/private?q=secret",
};

it("requires all three IDs, production, and privacy permission", () => {
  expect(managedAnalytics(env)).toEqual(keys);
  expect(managedAnalytics({ ...env, VERCEL_ENV: "preview" })).toBeUndefined();
  expect(
    managedAnalytics({ ...env, NEXT_PUBLIC_HEADSTREAM_KEY: "" }),
  ).toBeUndefined();
  expect(
    managedAnalytics({ ...env, NEXT_PUBLIC_TRACERKIT_KEY: "bad" }),
  ).toBeUndefined();
  expect(analyticsAllowed({ doNotTrack: "1" })).toBe(false);
  expect(analyticsAllowed({ globalPrivacyControl: true })).toBe(false);
  expect(fathomPath("/bible/bsb/john/1", "?q=private")).toBeNull();
  expect(fathomPath("/bible/bsb/john/1", "")).toBe("/bible/bsb/john/1");
});

it("exports only public Headstream pageviews with canonical paths and referring origins", () => {
  const result = safeHeadstreamBatch(
    {
      key: keys.headstream,
      events: [
        {
          ...event,
          properties: { note: "secret" },
          traits: { email: "private@example.com" },
        },
        {
          ...event,
          type: "identify",
          traits: { email: "private@example.com" },
        },
        ...["/search?q=secret", "/library", "/plans/import", "/settings"].map(
          (path) => ({ ...event, url: `https://scholionbible.com${path}` }),
        ),
        { ...event, url: "https://other.example/bible/bsb/john/1" },
      ],
    },
    keys.headstream,
  );
  expect(result?.events).toHaveLength(1);
  expect(result?.events[0]).toMatchObject({
    url: "https://scholionbible.com/bible/bsb/john/1",
    referrer: "https://example.com",
    properties: {},
  });
  expect(JSON.stringify(result)).not.toMatch(/secret|private|notes|traits/);
});

it("strips TracerKit identity hashes, query strings, fragments and error text", () => {
  const result = safeTracerkitBatch(
    {
      k: keys.tracerkit,
      a: id,
      i: { emh: "secret", gclid: "private" },
      b: [
        {
          t: id,
          k: "fired",
          s: id,
          ts: event.ts,
          u: url,
          e: "pageview",
          m: { message: "secret" },
        },
      ],
      tc: { u: url, r: event.referrer, s: id, ts: event.ts },
    },
    keys.tracerkit,
  );
  expect(result?.b[0]?.u).toBe("https://scholionbible.com/bible/bsb/john/1");
  expect(result?.tc?.r).toBe("https://example.com");
  expect(result?.i).toEqual({});
  expect(JSON.stringify(result)).not.toMatch(/secret|private|notes|emh|gclid/);
  expect(
    safeTracerkitBatch(
      {
        k: keys.tracerkit,
        b: [],
        tc: {
          u: "https://scholionbible.com/library",
          r: "",
          s: id,
          ts: event.ts,
        },
      },
      keys.tracerkit,
    ),
  ).toBeNull();
});

it("allows only the requested libraries and enforces their privacy attributes", () => {
  const result = safeLoaderConfig(
    {
      tags: [
        {
          id,
          kind: "script",
          src: "https://in.headstream.app/t.js",
          consentCategory: "none",
          attributes: { "data-endpoint": "https://other.example" },
        },
        {
          id,
          kind: "script",
          src: "https://cdn.usefathom.com/script.js",
          consentCategory: "none",
        },
        { id, kind: "inline", inlineCode: "secret", consentCategory: "none" },
        {
          id,
          kind: "script",
          src: "https://other.example/t.js",
          consentCategory: "none",
        },
      ],
    },
    keys,
  );
  expect(result?.tags).toHaveLength(2);
  expect(result?.tags[0]?.attributes["data-endpoint"]).toBe(
    "/api/analytics/headstream/collect",
  );
  expect(result?.tags[1]?.attributes["data-auto"]).toBe("false");
  expect(result?.tags[1]?.attributes["data-included-domains"]).toBe(
    "scholionbible.com",
  );
  expect(JSON.stringify(result)).not.toMatch(/other.example|inlineCode|secret/);
});

it("retains only bounded collector status metadata for TracerKit delivery health", () => {
  const result = safeTracerkitBatch(
    {
      k: keys.tracerkit,
      b: [
        {
          t: id,
          k: "loaded",
          s: id,
          ts: event.ts,
          u: url,
          m: {
            via: "collector",
            status: 202,
            message: "secret",
            identity: "private",
          },
        },
        {
          t: id,
          k: "error",
          s: id,
          ts: event.ts,
          u: url,
          m: { via: "script", message: "secret" },
        },
        {
          t: id,
          k: "error",
          s: id,
          ts: event.ts,
          u: url,
          m: { via: "collector", status: "secret" },
        },
      ],
    },
    keys.tracerkit,
  );
  expect(result?.b).toHaveLength(3);
  expect(result?.b[0]?.m).toEqual({ via: "collector", status: 202 });
  expect(result?.b[1]?.m).toBeUndefined();
  expect(result?.b[2]?.m).toBeUndefined();
  expect(JSON.stringify(result)).not.toMatch(/secret|private|message|identity/);
});
