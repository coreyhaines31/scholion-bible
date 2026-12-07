import { analyticsResponse } from "@/lib/analytics-relay";

type Context = { params: Promise<{ path: string[] }> };

export async function GET(request: Request, context: Context) {
  return analyticsResponse(request, (await context.params).path);
}

export const POST = GET;
