import { catalogueFilterKeys } from "../lib/catalogue-query.ts";

export async function onRequest({
  request,
  next,
}: {
  request: Request;
  next: () => Promise<Response>;
}) {
  const { hostname, pathname, searchParams } = new URL(request.url);
  const path = pathname.replace(/\/$/, "");
  const keys =
    path === "/notes" || path === "/experiments"
      ? catalogueFilterKeys[path]
      : undefined;
  const response = await next();

  const robots = hostname.endsWith(".pages.dev")
    ? "noindex"
    : keys?.some((key) => searchParams.has(key))
      ? "noindex, follow"
      : undefined;
  if (!robots) return response;
  if (response.headers.has("X-Robots-Tag")) return response;

  const headers = new Headers(response.headers);
  headers.set("X-Robots-Tag", robots);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
