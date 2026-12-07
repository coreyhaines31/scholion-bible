/// <reference lib="webworker" />
export {};
declare const SW_BUILD: {
  id: string;
  revision: string;
  assets: { url: string; sha256?: string }[];
};
const worker = self as unknown as ServiceWorkerGlobalScope;
const shellName = `scholion-shell-${SW_BUILD.id}`,
  dataName = `scholion-data-${SW_BUILD.revision}`;
type SourceAsset = { url: string; sha256: string; bytes: number };
let sourceAssets: Promise<Map<string, SourceAsset>> | undefined;
async function previousSource(url: string) {
  try {
    sourceAssets ??= (async () => {
      const response = await (
        await caches.open(dataName)
      ).match("/data/catalog.json");
      if (!response) throw new Error("No current source catalog");
      const catalog = (await response.json()) as { assets: SourceAsset[] };
      return new Map(catalog.assets.map((asset) => [asset.url, asset]));
    })().catch(() => {
      sourceAssets = undefined;
      return new Map<string, SourceAsset>();
    });
    const expected = (await sourceAssets).get(url);
    if (!expected || !/^[a-f0-9]{64}$/.test(expected.sha256)) return;
    for (const name of await caches.keys()) {
      if (name === dataName || !name.startsWith("scholion-data-")) continue;
      const response = await (await caches.open(name)).match(url);
      if (!response?.ok) continue;
      const bytes = await response.clone().arrayBuffer();
      if (bytes.byteLength !== expected.bytes) continue;
      const digest = await crypto.subtle.digest("SHA-256", bytes);
      const hash = Array.from(new Uint8Array(digest), (byte) =>
        byte.toString(16).padStart(2, "0"),
      ).join("");
      if (hash === expected.sha256) return response;
    }
  } catch {
    /* A missing or damaged old cache must not prevent an online fetch. */
  }
}
async function checked(asset: { url: string; sha256?: string }) {
  const response = await fetch(asset.url, { cache: "reload" });
  if (!response.ok) throw new Error(`Offline shell file failed: ${asset.url}`);
  if (asset.sha256) {
    const bytes = await response.clone().arrayBuffer(),
      digest = await crypto.subtle.digest("SHA-256", bytes),
      hash = Array.from(new Uint8Array(digest), (value) =>
        value.toString(16).padStart(2, "0"),
      ).join("");
    if (hash !== asset.sha256)
      throw new Error("Offline shell integrity mismatch");
  }
  return response;
}
worker.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(shellName);
      await Promise.all(
        SW_BUILD.assets.map(async (asset) =>
          cache.put(asset.url, await checked(asset)),
        ),
      );
      const data = await caches.open(dataName);
      await data.put(
        "/data/catalog.json",
        await checked({ url: "/data/catalog.json" }),
      );
    })(),
  );
});
worker.addEventListener("activate", (event) => {
  event.waitUntil(worker.clients.claim());
});
worker.addEventListener("message", (event) => {
  if (event.data?.type === "ACTIVATE_UPDATE") worker.skipWaiting();
});
worker.addEventListener("fetch", (event) => {
  const request = event.request,
    url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== worker.location.origin ||
    request.cache === "no-store"
  )
    return;
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(shellName),
          controller = new AbortController(),
          timer = setTimeout(() => controller.abort(), 3500);
        try {
          const response = await fetch(request, { signal: controller.signal });
          if (
            response.ok &&
            !url.search &&
            !url.pathname.startsWith("/plans/import")
          )
            await cache.put(url.pathname, response.clone());
          return response;
        } catch {
          const exact = !url.pathname.startsWith("/plans/import")
            ? await cache.match(url.pathname)
            : null;
          return (
            exact ??
            (await cache.match("/offline")) ??
            new Response("Connect once to prepare the offline reader.", {
              status: 503,
              headers: { "Content-Type": "text/plain" },
            })
          );
        } finally {
          clearTimeout(timer);
        }
      })(),
    );
    return;
  }
  if (
    url.pathname.startsWith("/data/") ||
    url.pathname.startsWith("/art/") ||
    url.pathname.startsWith("/maps/")
  ) {
    event.respondWith(
      (async () => {
        const cached = await (await caches.open(dataName)).match(url.pathname);
        if (cached) return cached;
        const previous = await previousSource(url.pathname);
        if (previous) return previous;
        try {
          return await fetch(request);
        } catch {
          return new Response("This source is not saved for offline reading.", {
            status: 503,
            headers: {
              "Content-Type": "text/plain",
              "Cache-Control": "no-store",
            },
          });
        }
      })(),
    );
    return;
  }
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/fonts/") ||
    url.pathname.startsWith("/brand/") ||
    url.pathname.startsWith("/wasm/")
  )
    event.respondWith(
      (async () => {
        const cache = await caches.open(shellName),
          key = url.pathname + url.search,
          cached = await cache.match(key);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) await cache.put(key, response.clone());
        return response;
      })(),
    );
});
