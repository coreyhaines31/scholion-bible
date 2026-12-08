import { expect, it, vi } from "vitest";
import { analyticsResponse } from "./analytics-relay";

const env = {
  VERCEL_ENV: "production",
  NEXT_PUBLIC_TRACERKIT_KEY: "tk_test_key_123456",
  NEXT_PUBLIC_HEADSTREAM_KEY: `hs_${"a".repeat(24)}`,
  NEXT_PUBLIC_FATHOM_SITE_ID: "ABCDEFGH",
};
const id = "aaaabbbb-cccc-4ddd-8eee-ffffffffffff";
const event = {
  event_id: id,
  anonymous_id: id,
  session_id: id,
  type: "pageview",
  ts: 1700000000000,
  url: "https://scholionbible.com/bible/bsb/john/1?q=private#notes-1",
  referrer: "https://example.com/private",
};
const path = ["headstream", "collect"];
const endpoint = "https://scholionbible.com/api/analytics/headstream/collect";
const request = (events = [event], headers: Record<string, string> = {}) =>
  new Request(endpoint, {
    method: "POST",
    headers: { Origin: "https://scholionbible.com", ...headers },
    body: JSON.stringify({ key: env.NEXT_PUBLIC_HEADSTREAM_KEY, events }),
  });

it("never contacts vendors for disabled environments, opt-outs or foreign origins", async () => {
  const send = vi.fn<typeof fetch>();
  expect(
    (
      await analyticsResponse(
        request(),
        path,
        { ...env, VERCEL_ENV: "preview" },
        send,
      )
    ).status,
  ).toBe(404);
  expect(
    (
      await analyticsResponse(
        request([event], { Origin: "https://other.example" }),
        path,
        env,
        send,
      )
    ).status,
  ).toBe(403);
  expect(
    (
      await analyticsResponse(
        request([event], { "sec-gpc": "1" }),
        path,
        env,
        send,
      )
    ).status,
  ).toBe(204);
  expect(
    (await analyticsResponse(request([event], { dnt: "1" }), path, env, send))
      .status,
  ).toBe(204);
  expect(
    (
      await analyticsResponse(
        request([{ ...event, url: "https://scholionbible.com/library" }]),
        path,
        env,
        send,
      )
    ).status,
  ).toBe(204);
  expect(send).not.toHaveBeenCalled();
});

it("bounds bodies and forwards no cookies, credentials or raw URL state", async () => {
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(null, { status: 204 }));
  expect(
    (
      await analyticsResponse(
        request([event], { Cookie: "secret", Authorization: "secret" }),
        path,
        env,
        send,
      )
    ).status,
  ).toBe(204);
  const [target, options] = send.mock.calls[0]!;
  expect(target).toBe("https://in.headstream.app/collect");
  expect(options?.redirect).toBe("error");
  expect(JSON.stringify(options)).not.toMatch(/secret|private|#notes/);
  const large = new Request(endpoint, {
    method: "POST",
    headers: { Origin: "https://scholionbible.com" },
    body: "x".repeat(65537),
  });
  expect((await analyticsResponse(large, path, env, send)).status).toBe(413);
  expect(send).toHaveBeenCalledTimes(1);
});

it("fails closed on malformed JSON, unknown routes and upstream failures", async () => {
  const send = vi.fn<typeof fetch>().mockRejectedValue(new Error("offline"));
  expect(
    (await analyticsResponse(request(), ["https:", "other.example"], env, send))
      .status,
  ).toBe(404);
  const invalid = new Request(endpoint, {
    method: "POST",
    headers: { Origin: "https://scholionbible.com" },
    body: "{",
  });
  expect((await analyticsResponse(invalid, path, env, send)).status).toBe(400);
  expect((await analyticsResponse(request(), path, env, send)).status).toBe(
    502,
  );
  expect(send).toHaveBeenCalledTimes(1);
});

it("serves only reviewed vendor configuration at the configured public key", async () => {
  const send = vi.fn<typeof fetch>().mockResolvedValue(
    Response.json({
      tags: [
        {
          id,
          kind: "script",
          src: "https://cdn.usefathom.com/script.js",
          consentCategory: "none",
          attributes: { "data-site": "UNREVIEWED", "data-auto": "true" },
        },
        { id, kind: "inline", inlineCode: "private" },
      ],
    }),
  );
  const configPath = ["tracerkit", "api", "c", env.NEXT_PUBLIC_TRACERKIT_KEY];
  const response = await analyticsResponse(
    new Request(
      `https://scholionbible.com/api/analytics/${configPath.join("/")}`,
    ),
    configPath,
    env,
    send,
  );
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect((await response.json()).tags).toMatchObject([
    {
      attributes: {
        "data-site": "ABCDEFGH",
        "data-auto": "false",
        "data-included-domains": "scholionbible.com",
      },
      proxied: false,
    },
  ]);
  expect(send.mock.calls[0]?.[0]).toBe(
    `https://tracerkit.com/api/c/${env.NEXT_PUBLIC_TRACERKIT_KEY}`,
  );
});

it("sanitizes tag-health traffic on the TracerKit ingest route", async () => {
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(null, { status: 204 }));
  const response = await analyticsResponse(
    new Request(
      "https://scholionbible.com/api/analytics/tracerkit/api/ingest",
      {
        method: "POST",
        headers: { Origin: "https://scholionbible.com" },
        body: JSON.stringify({
          k: env.NEXT_PUBLIC_TRACERKIT_KEY,
          a: id,
          i: { emh: "identity-must-not-leave" },
          b: [
            {
              t: id,
              k: "fired",
              u: event.url,
              s: id,
              ts: event.ts,
              e: "pageview",
            },
          ],
        }),
      },
    ),
    ["tracerkit", "api", "ingest"],
    env,
    send,
  );
  expect(response.status).toBe(204);
  expect(send.mock.calls[0]?.[0]).toBe("https://tracerkit.com/api/ingest");
  const forwarded = JSON.parse(send.mock.calls[0]?.[1]?.body as string);
  expect(forwarded.i).toEqual({});
  expect(forwarded.b[0].u).toBe("https://scholionbible.com/bible/bsb/john/1");
  expect(JSON.stringify(forwarded)).not.toMatch(/identity|private|#notes/);
});

it("preserves Headstream acceptance status without exposing the upstream body", async () => {
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValue(
      Response.json({ private: "upstream response" }, { status: 202 }),
    );
  const response = await analyticsResponse(request(), path, env, send);
  expect(response.status).toBe(202);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.text()).toBe("");
  send.mockResolvedValue(new Response(null, { status: 204 }));
  expect((await analyticsResponse(request(), path, env, send)).status).toBe(
    204,
  );
});
