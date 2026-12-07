import { afterEach, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";

type SourceRequest = {
  request: Request;
  respondWith: (response: Promise<Response>) => void;
};

async function sourceRequest(
  cached?: Response,
  previous?: { body: string; expected: string },
) {
  vi.resetModules();
  let handle: (event: SourceRequest) => void;
  vi.stubGlobal("SW_BUILD", { id: "test", revision: "test", assets: [] });
  vi.stubGlobal("self", {
    location: { origin: "https://example.test" },
    addEventListener(type: string, listener: (event: SourceRequest) => void) {
      if (type === "fetch") handle = listener;
    },
  });
  vi.stubGlobal("caches", {
    keys: async () => ["scholion-data-old", "scholion-data-test"],
    open: async (name: string) => ({
      match: async (url: string) => {
        if (name === "scholion-data-old" && previous)
          return new Response(previous.body);
        if (url === "/data/catalog.json" && previous)
          return new Response(
            JSON.stringify({
              assets: [
                {
                  url: "/data/translations/kjv/john/3.json",
                  sha256: createHash("sha256")
                    .update(previous.expected)
                    .digest("hex"),
                  bytes: Buffer.byteLength(previous.expected),
                },
              ],
            }),
          );
        return cached;
      },
    }),
  });
  await import("../service-worker");
  const respondWith = vi.fn();
  handle!({
    request: new Request(
      "https://example.test/data/translations/kjv/john/3.json",
    ),
    respondWith,
  });
  return respondWith.mock.calls[0][0] as Promise<Response>;
}

afterEach(() => vi.unstubAllGlobals());

it("serves a saved source without trying the unavailable network", async () => {
  const fetcher = vi.fn().mockRejectedValue(new TypeError("Offline"));
  vi.stubGlobal("fetch", fetcher);
  const response = await sourceRequest(new Response("saved chapter"));
  expect(await response.text()).toBe("saved chapter");
  expect(fetcher).not.toHaveBeenCalled();
});

it("returns a controlled unavailable response for an unsaved source offline", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Offline")));
  const response = await sourceRequest();
  expect(response.status).toBe(503);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.text()).toContain("not saved");
});

it("loads an uncached source normally when the network is available", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response("online chapter")),
  );
  const response = await sourceRequest();
  expect(response.status).toBe(200);
  expect(await response.text()).toBe("online chapter");
});

it("keeps verified downloads readable after the app source revision changes", async () => {
  const fetcher = vi.fn().mockRejectedValue(new TypeError("Offline"));
  vi.stubGlobal("fetch", fetcher);
  const response = await sourceRequest(undefined, {
    body: "unchanged source",
    expected: "unchanged source",
  });
  expect(await response.text()).toBe("unchanged source");
  expect(fetcher).not.toHaveBeenCalled();
});

it("rejects an old cached source whose bytes no longer match the current manifest", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Offline")));
  const response = await sourceRequest(undefined, {
    body: "changed source!!",
    expected: "unchanged source",
  });
  expect(response.status).toBe(503);
});

async function shellRequest(url: string, saved: Map<string, string>) {
  vi.resetModules();
  let handle: (event: SourceRequest) => void;
  vi.stubGlobal("SW_BUILD", { id: "test", revision: "test", assets: [] });
  vi.stubGlobal("self", {
    location: { origin: "https://example.test" },
    addEventListener(type: string, listener: (event: SourceRequest) => void) {
      if (type === "fetch") handle = listener;
    },
  });
  vi.stubGlobal("caches", {
    open: async () => ({
      match: async (key: string) =>
        saved.has(key) ? new Response(saved.get(key)) : undefined,
      put: async (key: string, response: Response) => {
        saved.set(key, await response.text());
      },
    }),
  });
  await import("../service-worker");
  const respondWith = vi.fn();
  handle!({
    request: new Request(`https://example.test${url}`),
    respondWith,
  });
  return respondWith.mock.calls[0][0] as Promise<Response>;
}

it("fetches versioned artwork instead of returning an older unversioned logo", async () => {
  const saved = new Map([["/brand/wordmark.svg", "previous logo"]]);
  const fetcher = vi.fn().mockResolvedValue(new Response("approved colophon"));
  vi.stubGlobal("fetch", fetcher);
  const response = await shellRequest(
    "/brand/wordmark.svg?v=colophon-1",
    saved,
  );
  expect(await response.text()).toBe("approved colophon");
  expect(saved.get("/brand/wordmark.svg?v=colophon-1")).toBe(
    "approved colophon",
  );
  expect(saved.get("/brand/wordmark.svg")).toBe("previous logo");
  expect(fetcher).toHaveBeenCalledOnce();
});

it("serves the exact saved artwork version without a network connection", async () => {
  const saved = new Map([
    ["/brand/wordmark.svg?v=colophon-1", "approved colophon"],
    ["/brand/wordmark.svg?v=previous", "previous logo"],
  ]);
  const fetcher = vi.fn().mockRejectedValue(new TypeError("Offline"));
  vi.stubGlobal("fetch", fetcher);
  const response = await shellRequest(
    "/brand/wordmark.svg?v=colophon-1",
    saved,
  );
  expect(await response.text()).toBe("approved colophon");
  expect(fetcher).not.toHaveBeenCalled();
});
