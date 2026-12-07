import { afterEach, expect, it, vi } from "vitest";

type SourceRequest = {
  request: Request;
  respondWith: (response: Promise<Response>) => void;
};

async function sourceRequest(cached?: Response) {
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
    open: async () => ({ match: async () => cached }),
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
