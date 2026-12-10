/**
 * Next's static exporter requires one parameter for each dynamic route.
 * Empty collections pass an unassigned value so the route's 404 handles it.
 */
export function withEmptyExportParam<T>(params: T[], missing: T): T[] {
  return process.env.CF_PAGES === "1" && params.length === 0
    ? [missing]
    : params;
}
