export function resolveSiteOrigin(
  value: string | undefined,
  requireConfigured = false
): string {
  const configured = value?.trim();
  if (!configured && !requireConfigured) return "http://localhost:3000";
  try {
    const url = new URL(configured ?? "");
    const host = url.hostname.replace(/\.$/, "");
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.origin === "null" ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      /(?:^|\.)example\.com$/i.test(host)
    )
      throw new Error("Invalid site origin");
    return url.origin;
  } catch {
    throw new Error(
      "Set NEXT_PUBLIC_SITE_URL to your site's HTTP or HTTPS origin without a path."
    );
  }
}
