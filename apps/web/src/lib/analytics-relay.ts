import { canonicalOrigin } from "./seo-policy";
import {
  headstreamOrigin,
  managedAnalytics,
  safeHeadstreamBatch,
  safeLoaderConfig,
  safeTracerkitBatch,
  tracerkitOrigin,
} from "./managed-analytics";

const maximumBytes = 64 * 1024;
const noStore = { "Cache-Control": "no-store" };
const empty = (status: number) =>
  new Response(null, { status, headers: noStore });

async function readBody(request: Pick<Request, "body">) {
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError("Missing body");
  const decoder = new TextDecoder();
  let size = 0,
    text = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maximumBytes) {
        await reader.cancel();
        throw new RangeError("Body too large");
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode()) as unknown;
  } finally {
    reader.releaseLock();
  }
}

export async function analyticsResponse(
  request: Request,
  path: string[],
  environment: Record<string, string | undefined> = process.env,
  send: typeof fetch = fetch,
) {
  const keys = managedAnalytics(environment);
  if (!keys) return empty(404);
  const resource = path.join("/");
  const config =
    resource === `tracerkit/api/c/${keys.tracerkit}` &&
    request.method === "GET";
  const tracerkit =
    resource === "tracerkit/api/ingest" && request.method === "POST";
  const headstream =
    resource === "headstream/collect" && request.method === "POST";
  if (!config && !tracerkit && !headstream) return empty(404);
  if (!config && request.headers.get("origin") !== canonicalOrigin)
    return empty(403);
  if (
    request.headers.get("sec-gpc") === "1" ||
    request.headers.get("dnt") === "1"
  )
    return empty(204);

  let body:
    | ReturnType<typeof safeTracerkitBatch>
    | ReturnType<typeof safeHeadstreamBatch> = null;
  if (!config) {
    try {
      const raw = await readBody(request);
      body = tracerkit
        ? safeTracerkitBatch(raw, keys.tracerkit)
        : safeHeadstreamBatch(raw, keys.headstream);
    } catch (error) {
      return empty(error instanceof RangeError ? 413 : 400);
    }
    if (!body) return empty(204);
  }
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Origin: canonicalOrigin,
  };
  if (headstream) {
    headers["User-Agent"] = (request.headers.get("user-agent") ?? "").slice(
      0,
      512,
    );
    const ip = environment.VERCEL === "1" && request.headers.get("x-real-ip");
    if (ip && /^[a-f0-9.:]{3,64}$/i.test(ip))
      headers["X-Headstream-Forwarded-For"] = ip;
  }
  const url = config
    ? `${tracerkitOrigin}/api/c/${keys.tracerkit}`
    : tracerkit
      ? `${tracerkitOrigin}/api/ingest`
      : `${headstreamOrigin}/collect`;
  try {
    const response = await send(url, {
      method: config ? "GET" : "POST",
      headers,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) return empty(502);
    if (!config) return empty(headstream ? response.status : 204);
    const result = safeLoaderConfig(await readBody(response), keys);
    return result ? Response.json(result, { headers: noStore }) : empty(502);
  } catch {
    return empty(502);
  }
}
